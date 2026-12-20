import { Actor, log } from 'apify';

const BASE_URL = 'https://geopulse.creasework.com';
const UPGRADE_STARTER = `${BASE_URL}/buy/instant?pack=starter_monthly&ref=apify`;
const UPGRADE_PRO = `${BASE_URL}/buy/instant?pack=pro_monthly&ref=apify`;

async function mintFreeKey() {
  const res = await fetch(`${BASE_URL}/v1/keys/free`, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok || !data || !(data.api_key || data.key)) {
    throw new Error(`Could not mint free GeoPulse key (HTTP ${res.status}): ${text.slice(0, 200)} | Starter €29/mo (FOUNDING20 = 20% off 3 mo): ${UPGRADE_STARTER}`);
  }
  return data.api_key || data.key;
}

async function safeChargeGeoAudit(usingOwnKey) {
  if (usingOwnKey) return;
  try {
    await Actor.charge({ eventName: 'geo-audit', count: 1 });
  } catch (err) {
    // Gracefully skip if Pay-Per-Event pricing is not yet enabled on the Actor.
    log.debug(`Actor.charge skipped: ${err && err.message ? err.message : String(err)}`);
  }
}

await Actor.init();
let didFail = false;

try {
  const input = (await Actor.getInput()) || {};
  const mode = ['audit', 'llms_txt', 'compare'].includes(input.mode) ? input.mode : 'audit';
  const rawUrls = Array.isArray(input.urls) ? input.urls : [];
  const urls = [...new Set(rawUrls.map(u => String(u || '').trim()).filter(Boolean))].slice(0, 50);

  if (!urls.length) {
    throw new Error('Input "urls" must be a non-empty array of public website URLs (e.g. ["https://example.com"]).');
  }

  let apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  const usingOwnKey = Boolean(apiKey);
  if (!apiKey) {
    log.info('No apiKey provided — minting a free GeoPulse key...');
    apiKey = await mintFreeKey();
  }

  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (mode === 'compare') {
    const competitorUrl = String(input.competitorUrl || '').trim();
    if (!competitorUrl) {
      throw new Error('Input "competitorUrl" is required when mode is "compare".');
    }
    log.info(`Comparing ${urls[0]} vs ${competitorUrl} ...`);
    const res = await fetch(`${BASE_URL}/v1/compare`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ your_url: urls[0], competitor_url: competitorUrl }),
      signal: AbortSignal.timeout(45000),
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    if (!res.ok || !data || data.ok === false || data.error) {
      const msg = (data && (data.error || data.message)) || `HTTP ${res.status}: ${text.slice(0, 200)}`;
      throw new Error(`Compare failed (${msg}). Pro €79/mo (FOUNDING20 = 20% off 3 mo): ${UPGRADE_PRO}`);
    }
    await Actor.pushData({
      url: urls[0],
      competitor_url: competitorUrl,
      mode: 'compare',
      ok: true,
      score: data.yours?.score ?? data.your_score ?? null,
      grade: data.yours?.grade ?? data.your_grade ?? null,
      comparison: data,
    });
    await safeChargeGeoAudit(usingOwnKey);
    log.info('Comparison complete.');
  } else {
    let okCount = 0;
    let failCount = 0;
    let firstLlms = '';

    for (const url of urls) {
      log.info(`Auditing (${mode}): ${url} ...`);
      const res = await fetch(`${BASE_URL}/v1/audit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(35000),
      });
      const text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch {}

      if (res.status === 402 || res.status === 429) {
        const msg = (data && (data.error || data.message)) || text.slice(0, 200);
        log.warning(`Quota reached on ${url} (HTTP ${res.status}): ${msg}. Upgrade (FOUNDING20 = 20% off 3 mo): ${UPGRADE_PRO}`);
        await Actor.pushData({ url, mode, ok: false, status: res.status, error: msg, upgrade_url: UPGRADE_PRO });
        failCount++;
        if (res.status === 402) break;
        continue;
      }

      if (!res.ok || !data || data.ok === false || data.error) {
        const msg = (data && (data.error || data.message)) || `HTTP ${res.status}: ${text.slice(0, 200)}`;
        log.warning(`Audit failed on ${url}: ${msg}`);
        await Actor.pushData({ url, mode, ok: false, status: res.status, error: msg });
        failCount++;
        continue;
      }

      const bots = Array.isArray(data.bots) ? data.bots : [];
      const blockedBots = bots.filter(b => b && b.allowed === false).map(b => b.bot || b.name).filter(Boolean);
      const llmsTxtExists = Boolean(data.llms_txt_exists || data.checks?.llms_txt?.status === 'pass');
      const generatedLlms = String(data.generated_llms_txt || '');
      if (mode === 'llms_txt' && !firstLlms && generatedLlms) firstLlms = generatedLlms;

      await Actor.pushData({
        url,
        mode,
        ok: true,
        score: data.score ?? null,
        grade: data.grade ?? null,
        llms_txt_exists: llmsTxtExists,
        blocked_bots: blockedBots,
        bots,
        generated_llms_txt: generatedLlms || null,
        report_url: data.report_url || null,
        checks: data.checks || null,
        issues: Array.isArray(data.issues) ? data.issues : [],
      });

      await safeChargeGeoAudit(usingOwnKey);
      okCount++;
    }

    if (mode === 'llms_txt' && firstLlms) {
      await Actor.setValue('LLMS_TXT', firstLlms, { contentType: 'text/plain; charset=utf-8' });
    }

    log.info(`Done: ${okCount} audited, ${failCount} failed.`);
    if (okCount === 0 && failCount > 0) {
      throw new Error(`All ${failCount} GEO audit request(s) failed.`);
    }
  }
} catch (err) {
  didFail = true;
  const msg = err && err.message ? err.message : String(err);
  log.error(msg);
  await Actor.fail(msg);
} finally {
  if (!didFail) await Actor.exit();
}
