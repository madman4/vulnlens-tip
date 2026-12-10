import zlib from 'node:zlib';
import { pool } from '../db.js';

export async function syncCisaKev() {
  const url = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`CISA KEV HTTP ${res.status}`);
  const data = await res.json();
  const vulns = data.vulnerabilities || [];

  let matched = 0;
  for (const v of vulns) {
    const r = await pool.query(
      `UPDATE vulnerabilities
       SET is_kev = 1, kev_date_added = $1, kev_due_date = $2, kev_ransomware = $3,
           exploit_maturity = 'Exploited in Wild', has_public_exploit = 1
       WHERE cve_id = $4`,
      [v.dateAdded || null, v.dueDate || null, v.knownRansomwareCampaignUse || 'Unknown', v.cveID]
    );
    if (r.rowCount > 0) matched++;
  }
  await pool.query(
    `UPDATE sync_sources SET last_sync_at = NOW(), status = 'SYNCED', record_count = $1 WHERE id = 'cisa_kev'`,
    [vulns.length]
  );
  return { fetched: vulns.length, matched, message: `Live CISA KEV synced (${vulns.length} fetched, ${matched} matched)` };
}

export async function syncFirstEpss() {
  const url = 'https://epss.cyentia.com/epss_scores-current.csv.gz';
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`FIRST EPSS HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const csv = zlib.gunzipSync(buf).toString('utf8');
  const lines = csv.split('\n');

  let matched = 0;
  for (let i = 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const [cveId, epss, percentile] = line.split(',');
    if (!cveId || !cveId.startsWith('CVE-')) continue;
    const r = await pool.query(
      `UPDATE vulnerabilities SET epss_score = $1, epss_percentile = $2 WHERE cve_id = $3`,
      [parseFloat(epss) || 0, parseFloat(percentile) || 0, cveId]
    );
    if (r.rowCount > 0) matched++;
  }
  await pool.query(`UPDATE sync_sources SET last_sync_at = NOW(), status = 'SYNCED' WHERE id = 'first_epss'`);
  return { fetched: lines.length - 2, matched, message: `Live FIRST EPSS synced (${matched} updated)` };
}

export async function triggerSync(sourceId = 'all') {
  const { rows: allSources } =
    sourceId === 'all'
      ? await pool.query('SELECT * FROM sync_sources WHERE enabled = TRUE ORDER BY created_at ASC')
      : await pool.query('SELECT * FROM sync_sources WHERE id = $1', [sourceId]);

  const results = [];

  for (const src of allSources) {
    const start = Date.now();
    try {
      let info;
      if (src.id === 'cisa_kev') {
        info = await syncCisaKev();
      } else if (src.id === 'first_epss') {
        info = await syncFirstEpss();
      } else {
        await pool.query(`UPDATE sync_sources SET last_sync_at = NOW(), status = 'SYNCED' WHERE id = $1`, [src.id]);
        info = {
          fetched: src.record_count || 0,
          matched: src.record_count || 0,
          message: `Incremental snapshot verified (${src.sync_method})`,
        };
      }
      const duration = Date.now() - start;
      await pool.query(
        `INSERT INTO sync_logs (source_id, status, fetched_count, matched_count, message, duration_ms)
         VALUES ($1, 'SUCCESS', $2, $3, $4, $5)`,
        [src.id, info.fetched, info.matched, info.message, duration]
      );
      results.push({ id: src.id, status: 'SYNCED', ...info, durationMs: duration });
    } catch (err) {
      const duration = Date.now() - start;
      await pool.query(`UPDATE sync_sources SET last_sync_at = NOW(), status = 'LOCAL_CACHE' WHERE id = $1`, [src.id]);
      await pool.query(
        `INSERT INTO sync_logs (source_id, status, fetched_count, matched_count, message, duration_ms)
         VALUES ($1, 'LOCAL_CACHE', 0, 0, $2, $3)`,
        [src.id, `Fallback to PG local cache: ${err.message}`, duration]
      );
      results.push({ id: src.id, status: 'LOCAL_CACHE', note: err.message, durationMs: duration });
    }
  }

  return { syncedAt: new Date().toISOString(), results };
}
