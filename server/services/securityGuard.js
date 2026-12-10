import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

const ALLOWED_ALERT_HOSTS = {
  dingtalk: ['oapi.dingtalk.com'],
  feishu: ['open.feishu.cn', 'open.larksuite.com'],
  wecom: ['qyapi.weixin.qq.com'],
};

function isPrivateIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 10) return true;                          // 10.0.0.0/8
  if (a === 127) return true;                         // 127.0.0.0/8 loopback
  if (a === 0) return true;                           // 0.0.0.0/8
  if (a === 169 && b === 254) return true;            // 169.254.0.0/16 cloud metadata / link-local
  if (a === 172 && b >= 16 && b <= 31) return true;   // 172.16.0.0/12 Docker / private
  if (a === 192 && b === 168) return true;            // 192.168.0.0/16 LAN
  if (a === 100 && b >= 64 && b <= 127) return true;  // 100.64.0.0/10 CGNAT
  return false;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) return isPrivateIpv4(ip);
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe80:')) return true;                        // link-local
    if (lower.startsWith('::ffff:')) return isPrivateIpv4(lower.slice(7));
    return false;
  }
  return true;
}

export function isValidHttpUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Strict SSRF guard for outbound HTTP requests (AI providers, webhooks, custom sync URLs).
 */
export async function assertSafeOutboundUrl(rawUrl, options = {}) {
  const { allowOllamaLocal = false, channelType = null } = options;
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('URL 格式不合法');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('仅允许 http:// 或 https:// 协议');
  }

  const host = parsed.hostname.toLowerCase();

  // Explicit allowlist for local Ollama container-to-host bridge
  if (
    allowOllamaLocal &&
    (host === 'host.docker.internal' || host === 'localhost' || host === '127.0.0.1') &&
    (parsed.port === '11434' || parsed.port === '')
  ) {
    return parsed.toString();
  }

  // Require HTTPS for external cloud APIs & webhooks
  if (parsed.protocol !== 'https:') {
    throw new Error('外部 API / Webhook 必须使用 https:// 加密协议（仅本地 Ollama 允许 http）');
  }

  // Strict domain allowlist for official IM webhook channels
  if (channelType && ALLOWED_ALERT_HOSTS[channelType]) {
    const allowed = ALLOWED_ALERT_HOSTS[channelType];
    if (!allowed.includes(host)) {
      throw new Error(`为防止 SSRF，${channelType} 通道仅允许官方域名：${allowed.join(', ')}`);
    }
  }

  // Block raw private IPs & internal Docker hostnames
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('禁止访问内网或回环 IP 地址 (SSRF 防护)');
    return parsed.toString();
  }

  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || !host.includes('.')) {
    throw new Error('禁止访问内网主机名或容器内部服务 (SSRF 防护)');
  }

  // DNS resolution check to prevent DNS rebinding / internal resolution
  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length) throw new Error('域名 DNS 解析失败');
    for (const r of records) {
      if (isPrivateIp(r.address)) {
        throw new Error(`域名 ${host} 解析到内网地址 (${r.address})，已被 SSRF 防护拦截`);
      }
    }
  } catch (err) {
    if (err.message.includes('SSRF')) throw err;
    throw new Error(`域名解析失败: ${err.message}`);
  }

  return parsed.toString();
}

export function maskSecret(val) {
  if (!val || typeof val !== 'string' || !val.trim()) return '';
  const s = val.trim();
  if (s.length <= 8) return '****';
  return `${s.slice(0, 4)}****${s.slice(-4)}`;
}

export function maskAlertConfig(config = {}) {
  const out = { ...config };
  if (out.secret) {
    out.secret_masked = maskSecret(out.secret);
    out.has_secret = true;
    delete out.secret;
  }
  if (typeof out.webhook === 'string' && out.webhook.includes('=')) {
    try {
      const u = new URL(out.webhook);
      for (const key of ['access_token', 'key', 'token']) {
        if (u.searchParams.has(key)) {
          u.searchParams.set(key, maskSecret(u.searchParams.get(key)));
        }
      }
      out.webhook_masked = u.toString();
    } catch {
      out.webhook_masked = maskSecret(out.webhook);
    }
    delete out.webhook;
  } else if (typeof out.webhook === 'string' && out.webhook.includes('/hook/')) {
    const idx = out.webhook.indexOf('/hook/');
    out.webhook_masked = out.webhook.slice(0, idx + 6) + maskSecret(out.webhook.slice(idx + 6));
    delete out.webhook;
  }
  return out;
}

/**
 * Optional Bearer token authentication for admin/write APIs.
 * Active automatically when ADMIN_API_TOKEN is configured in environment.
 */
export function requireAdminAuth(req, res, next) {
  const configuredToken = (process.env.ADMIN_API_TOKEN || '').trim();
  if (!configuredToken) return next();

  const authHeader = String(req.headers.authorization || '');
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!provided) {
    return res.status(401).json({ error: 'Unauthorized: missing Bearer token' });
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(configuredToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: 'Forbidden: invalid admin token' });
  }
  return next();
}
