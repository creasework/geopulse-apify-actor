# GeoPulse — AI Search, GEO & `/llms.txt` Auditor (ChatGPT, Claude, Perplexity)

Audit up to **50 URLs per run** for AI Search & Generative Engine Optimization (GEO) readiness — **zero third-party LLM/AI API calls**, processed on Creasework's dedicated server (OVHcloud Canada).

Operated by **Creasework** (`hello@creasework.com`).

## 3 Supported Modes
- **`audit`:** Full 7-pillar GEO scorecard (`0–100`, Grade `A+–F`) checking `robots.txt` access for `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, `/llms.txt`, JS-free extractability, JSON-LD entity graph, raw-HTML pricing readability, `sitemap.xml`, and WAF challenge risk.
- **`llms_txt`:** Same audit plus saves the auto-generated ready-to-paste `llms.txt` to the KV Store (`LLMS_TXT` record).
- **`compare`:** Side-by-side GEO gap audit (`urls[0]` vs `competitorUrl`, requires Pro or Agency key).

## Example Input

```json
{
  "mode": "llms_txt",
  "urls": ["https://example.com"]
}
```

## Pricing & Direct Recurring Plans (Save 20% for 3 Months w/ `FOUNDING20`)

Leave `apiKey` empty to auto-mint a **free key (no signup)**, or connect a direct GeoPulse plan for continuous regression monitoring, Slack/Discord/webhook alerts, competitor compare API, and **6-tool remote MCP server** (2 months free on annual billing):

| Plan | Monthly | Annual *(2 mo free)* | Highlights |
| :--- | ---: | ---: | :--- |
| **Free** | €0 | €0 | Instant key (`POST /v1/keys/free`), 7-pillar audit & `/llms.txt` generator |
| **Starter** | **€29/mo** | €290/yr | Continuous GEO monitoring & webhook/Slack/Discord alerts |
| **Pro** *(Most Popular)* | **€79/mo** | €790/yr | More domains + **Competitor Compare API** + MCP |
| **Agency** | **€199/mo** | €1,990/yr | Multi-client monitoring & white-label printable GEO reports |

> **Founding members:** use code **`FOUNDING20`** at checkout for **20% off your first 3 months**.

- **Start Pro instantly (`€79/mo`):** https://geopulse.creasework.com/buy/instant?pack=pro_monthly&ref=apify
- **Start Starter instantly (`€29/mo`):** https://geopulse.creasework.com/buy/instant?pack=starter_monthly&ref=apify
- **Compare plans & live demo:** https://geopulse.creasework.com/pricing
- **GitHub Action (`@v1`):** [`creasework/geopulse-action`](https://github.com/creasework/geopulse-action) · **CLI:** [`creasework/geopulse-cli`](https://github.com/creasework/geopulse-cli) · **MCP:** https://geopulse.creasework.com/mcp-server
- **Support:** `hello@creasework.com`
