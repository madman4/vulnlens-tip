import { pool } from '../db.js';

const CVE_REGEX = /^CVE-\d{4}-\d{4,}$/i;

export function extractExactCveId(input) {
  if (!input) return null;
  const trimmed = String(input).trim().toUpperCase();
  return CVE_REGEX.test(trimmed) ? trimmed : null;
}

function mapSeverity(score, rawLabel) {
  const s = (rawLabel || '').toUpperCase();
  if (['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(s)) return s;
  if (typeof score === 'number') {
    if (score >= 9.0) return 'CRITICAL';
    if (score >= 7.0) return 'HIGH';
    if (score >= 4.0) return 'MEDIUM';
    if (score > 0) return 'LOW';
  }
  return 'MEDIUM';
}

export async function fetchAndIngestLiveCve(rawCveId) {
  const cveId = extractExactCveId(rawCveId);
  if (!cveId) return null;

  try {
    const [mitreRes, osvRes, epssRes] = await Promise.allSettled([
      fetch(`https://cveawg.mitre.org/api/cve/${encodeURIComponent(cveId)}`, {
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`https://api.osv.dev/v1/vulns/${encodeURIComponent(cveId)}`, {
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`https://api.first.org/data/v1/epss?cve=${encodeURIComponent(cveId)}`, {
        signal: AbortSignal.timeout(6000),
      }),
    ]);

    let mitre = null;
    if (mitreRes.status === 'fulfilled' && mitreRes.value.ok) {
      mitre = await mitreRes.value.json();
    }

    let osv = null;
    if (osvRes.status === 'fulfilled' && osvRes.value.ok) {
      osv = await osvRes.value.json();
    }

    let epssScore = 0;
    let epssPercentile = 0;
    if (epssRes.status === 'fulfilled' && epssRes.value.ok) {
      const epssData = await epssRes.value.json();
      const entry = epssData?.data?.[0];
      if (entry) {
        epssScore = parseFloat(entry.epss) || 0;
        epssPercentile = parseFloat(entry.percentile) || 0;
      }
    }

    if (!mitre && !osv) return null;

    const cna = mitre?.containers?.cna || {};
    const adpList = Array.isArray(mitre?.containers?.adp) ? mitre.containers.adp : [];
    const meta = mitre?.cveMetadata || {};

    // Extract description
    const descs = Array.isArray(cna.descriptions) ? cna.descriptions : [];
    const zhDesc = descs.find((d) => d.lang?.toLowerCase().startsWith('zh'))?.value;
    const enDesc = descs.find((d) => d.lang?.toLowerCase().startsWith('en'))?.value;
    const description = zhDesc || enDesc || osv?.details || osv?.summary || `${cveId} 官方漏洞记录`;

    // Extract vendor & product
    const affectedList = Array.isArray(cna.affected) ? cna.affected : [];
    const firstAff = affectedList[0] || {};
    const vendor = firstAff.vendor && firstAff.vendor !== 'n/a' ? firstAff.vendor : (osv?.affected?.[0]?.package?.ecosystem || 'Unknown');
    const product = firstAff.product && firstAff.product !== 'n/a' ? firstAff.product : (osv?.affected?.[0]?.package?.name || 'Unknown');

    const title =
      cna.title ||
      osv?.summary ||
      `${vendor !== 'Unknown' ? `${vendor} ` : ''}${product !== 'Unknown' ? `${product} ` : ''}${cveId} 安全漏洞`;

    // Extract CVSS metrics from CNA or ADP
    const allMetrics = [
      ...(Array.isArray(cna.metrics) ? cna.metrics : []),
      ...adpList.flatMap((a) => (Array.isArray(a.metrics) ? a.metrics : [])),
    ];

    let cvssV3Score = null;
    let cvssV3Vector = null;
    let cvssV2Score = null;
    let cvssV2Vector = null;
    let rawSev = null;

    for (const m of allMetrics) {
      const v3 = m.cvssV3_1 || m.cvssV3_0 || m.cvssV4_0;
      if (v3 && cvssV3Score == null) {
        cvssV3Score = typeof v3.baseScore === 'number' ? v3.baseScore : null;
        cvssV3Vector = v3.vectorString || null;
        rawSev = rawSev || v3.baseSeverity;
      }
      if (m.cvssV2_0 && cvssV2Score == null) {
        cvssV2Score = typeof m.cvssV2_0.baseScore === 'number' ? m.cvssV2_0.baseScore : null;
        cvssV2Vector = m.cvssV2_0.vectorString || null;
      }
    }

    const severity = mapSeverity(cvssV3Score, rawSev);

    // Extract CWE
    const probTypes = [
      ...(Array.isArray(cna.problemTypes) ? cna.problemTypes : []),
      ...adpList.flatMap((a) => (Array.isArray(a.problemTypes) ? a.problemTypes : [])),
    ];
    let cweId = null;
    let cweName = null;
    for (const pt of probTypes) {
      for (const d of pt.descriptions || []) {
        if (d.cweId || d.description?.startsWith('CWE-')) {
          cweId = d.cweId || d.description.match(/CWE-\d+/)?.[0] || null;
          cweName = d.description || cweId;
          break;
        }
      }
      if (cweId) break;
    }

    const publishedDate = (meta.datePublished || osv?.published || new Date().toISOString()).slice(0, 10);
    const updatedDate = (meta.dateUpdated || osv?.modified || publishedDate).slice(0, 10);
    const state = meta.state === 'REJECTED' ? 'REJECTED' : cvssV3Score == null ? 'PRE_NVD' : 'PUBLISHED';

    const isRemote = cvssV3Vector ? cvssV3Vector.includes('AV:N') ? 1 : 0 : 1;
    const refs = [
      ...(Array.isArray(cna.references) ? cna.references.map((r) => r.url).filter(Boolean) : []),
      ...(Array.isArray(osv?.references) ? osv.references.map((r) => r.url).filter(Boolean) : []),
      `https://nvd.nist.gov/vuln/detail/${cveId}`,
    ];
    const uniqueRefs = Array.from(new Set(refs)).slice(0, 12);

    const sources = ['CVEProject/cvelistV5 (实时拉取)'];
    if (osv) sources.push('Google OSV');
    if (epssScore > 0) sources.push('FIRST EPSS');

    const ecosystem = osv?.affected?.[0]?.package?.ecosystem || 'Web Application';

    // Persist into PostgreSQL
    await pool.query(
      `INSERT INTO vulnerabilities (
        cve_id, avd_id, title, description, severity,
        cvss_v3_score, cvss_v3_vector, cvss_v2_score, cvss_v2_vector,
        cwe_id, cwe_name, vendor, product, ecosystem,
        published_date, updated_date, state,
        is_solvable, is_remotely_exploitable, has_public_exploit,
        is_kev, epss_score, epss_percentile, exploit_maturity, poc_count,
        remediation, references_json, sources_json
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28
      )
      ON CONFLICT (cve_id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        severity = EXCLUDED.severity,
        cvss_v3_score = COALESCE(EXCLUDED.cvss_v3_score, vulnerabilities.cvss_v3_score),
        cvss_v3_vector = COALESCE(EXCLUDED.cvss_v3_vector, vulnerabilities.cvss_v3_vector),
        cwe_id = COALESCE(EXCLUDED.cwe_id, vulnerabilities.cwe_id),
        cwe_name = COALESCE(EXCLUDED.cwe_name, vulnerabilities.cwe_name),
        vendor = EXCLUDED.vendor,
        product = EXCLUDED.product,
        published_date = EXCLUDED.published_date,
        updated_date = EXCLUDED.updated_date,
        epss_score = GREATEST(EXCLUDED.epss_score, vulnerabilities.epss_score),
        references_json = EXCLUDED.references_json,
        sources_json = EXCLUDED.sources_json`,
      [
        cveId, cveId.replace('CVE-', 'AVD-'), title, description, severity,
        cvssV3Score, cvssV3Vector, cvssV2Score, cvssV2Vector,
        cweId, cweName, vendor, product, ecosystem,
        publishedDate, updatedDate, state,
        1, isRemote, 0,
        0, epssScore, epssPercentile, 'Unproven', 0,
        '请关注官方厂商安全通告并及时升级至受支持的安全版本。',
        JSON.stringify(uniqueRefs),
        JSON.stringify(sources),
      ]
    );

    // Persist OSV or CNA affected version ranges
    await pool.query('DELETE FROM osv_affected WHERE cve_id = $1', [cveId]);
    if (Array.isArray(osv?.affected) && osv.affected.length > 0) {
      for (const aff of osv.affected.slice(0, 8)) {
        const pkg = aff.package?.name || product;
        const eco = aff.package?.ecosystem || ecosystem;
        const evs = aff.ranges?.[0]?.events || [];
        const intro = evs.find((e) => e.introduced)?.introduced || '0';
        const fixed = evs.find((e) => e.fixed)?.fixed || '待发布';
        await pool.query(
          `INSERT INTO osv_affected (cve_id, osv_id, ecosystem, package_name, introduced_version, fixed_version, affected_range)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [cveId, osv.id || cveId, eco, pkg, intro, fixed, `>= ${intro}, < ${fixed}`]
        );
      }
    } else if (affectedList.length > 0) {
      for (const aff of affectedList.slice(0, 6)) {
        const pkg = `${aff.vendor || vendor}/${aff.product || product}`;
        const vers = Array.isArray(aff.versions) ? aff.versions : [];
        const vStr = vers
          .map((v) => `${v.version || '*'}${v.lessThan ? ` < ${v.lessThan}` : v.lessThanOrEqual ? ` <= ${v.lessThanOrEqual}` : ''}`)
          .join(', ') || '详见官方通告';
        await pool.query(
          `INSERT INTO osv_affected (cve_id, osv_id, ecosystem, package_name, introduced_version, fixed_version, affected_range)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [cveId, cveId, ecosystem, pkg, vers[0]?.version || '-', vers[0]?.lessThan || '参见通告', vStr]
        );
      }
    }

    const { rows } = await pool.query('SELECT * FROM vulnerabilities WHERE cve_id = $1', [cveId]);
    return rows[0] || null;
  } catch (err) {
    console.error(`[Live CVE Lookup] Error fetching ${cveId}:`, err.message);
    return null;
  }
}
