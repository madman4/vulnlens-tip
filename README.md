<p align="center">
  <a href="./README_zh.md">简体中文</a> | English
</p>

# VulnLens TIP — Enterprise Vulnerability Intelligence, Posture & SOAR Platform

> VulnLens Threat Intelligence & Posture Platform (TIP + SOAR)

VulnLens TIP is an integrated enterprise security operations platform that combines full-spectrum vulnerability intelligence (TIP), security media threat radar, AI-assisted detection and defense rule generation, and automated Security Orchestration, Automation, and Response (SOAR).

Built around real-world enterprise SecOps workflows, the platform connects Executive Posture Overview, 01 Threat Monitoring & Alerting, 02 Incident Response & SOAR, and 03 Detection, Defense & Telemetry into a single closed loop, helping security teams shift from reactive patching to proactive incident response.

The data layer ingests 7 official open vulnerability feeds plus 8 real-time security media RSS sources into PostgreSQL 16 keyed by standard `CVE-ID`, paired with Redis 7 real-time Pub/Sub and Celery background workers — zero API key barriers, no rate limits, and ready to run via Docker Compose.

---

## Interface Preview

### Executive Posture & Ops Command
<img src="./docs/screenshots/01-executive-dashboard.png" alt="Executive Posture & Ops Command" width="100%" />

### Hot Threat Intel Radar (Enterprise Component Prioritization)
<img src="./docs/screenshots/02-hot-intel.png" alt="Hot Threat Intel Radar" width="100%" />

### Vulnerability Trends & Analytics
<img src="./docs/screenshots/03-vuln-trends.png" alt="Vulnerability Trends & Analytics" width="100%" />

### Vendors & OSV Ecosystem Risk Treemap
<img src="./docs/screenshots/04-vendors-treemap.png" alt="Vendors & OSV Ecosystem Risk Treemap" width="100%" />

### SOAR Incident Response War Room
<img src="./docs/screenshots/05-soar-war-room.png" alt="SOAR Incident Response War Room" width="100%" />

### AI Defense Studio
<img src="./docs/screenshots/06-ai-studio.png" alt="AI Defense Studio" width="100%" />

---

## 1. Core Capabilities

### Overview: Executive Posture & Ops Command
- Priority Emergency Ticker: Continuously scrolls the highest-priority vulnerabilities ranked by media hype, exploit ease, enterprise component whitelist, and CISA KEV/EPSS, supporting hover pause and one-click incident launch.
- Full-Lifecycle Posture Summary: Displays global CVE coverage, active SOAR incidents, work-order closure rate, MTTR, 3-stage AI rule inventory, and live security media headlines on a single screen.
- Direct Drill-Down: Launch a SOAR incident directly from top trending CVEs or jump straight into any active war room.

---

### 01 Threat Monitoring & Alerting

#### 1. Hot Threat Intel Radar
- Enterprise Component Noise Reduction: Built-in whitelist of 99 widely deployed enterprise components (OS kernels, Nginx/Tomcat/Spring/WebLogic, MySQL/PostgreSQL/Redis/Kafka/ClickHouse/Elasticsearch, Docker/Kubernetes/Harbor/Jenkins/GitLab, etc.) to filter out long-tail plugin noise.
- Real-Time Media Aggregation & Composite Scoring: Ingests RSS feeds from BleepingComputer, The Hacker News, Wiz Blog, Google Cloud Security, Reddit r/netsec, Reddit r/cybersecurity, Ars Technica, and Wired, combining mention velocity, user click counts, PoC maturity, network reachability, and EPSS/KEV into `hype_score`, `exploit_ease_score`, and `emergency_score`.
- AI Triage & One-Click Escalation: Invokes configured OpenAI-compatible LLMs (DeepSeek, OpenAI, Qwen, Ollama, etc.) to assess practical exploitability and remediation steps, with one-click SOAR incident creation.

#### 2. Vulnerability Trends & Analytics
- Fixed Core KPI Cards: All-time historical CVE total, current calendar year total, daily actual high/critical additions, daily actual updates, CISA KEV count, and public PoC count.
- Dynamic Time Granularity: Switch between Day, Week, Month, Quarter, and Year to synchronize all downstream charts.
- 1999–2026 Historical Trend Charts: Full timeline volume and severity stacked area charts with interactive `dataZoom` scrubbing and an inline callout explaining the August 2024 NVD backlog clearance spike.
- Three-Ring Overview & Flattened Venn Analysis: Tracks `Pre-NVD`, `New`, and `Updated` volumes alongside a `Solvable x Exploit x Remote` intersection chart with click-to-drill-down filtering.
- Monthly Prioritized Vulnerability Report & Multi-Dimensional Distributions: Breakdowns across CVSS v3, CVSS v2, EPSS probability, PoC evidence tiers, severity, CWE, and OSV ecosystems.

#### 3. Vulnerability Library & Global Instant Search
- Press `Cmd/Ctrl+K` for instant global search by CVE-ID, vendor, product, CWE, or keyword. Filter by specific Day/Week/Month/Year selectors and top vendors, accompanied by 7 live KPI summary cards (Total, Critical, High, Medium, Low, CISA KEV, Public PoC).
- Live Upstream Backfill: Searching any standard `CVE-YYYY-NNNN+` not yet in the local database triggers live lookup against `CVEProject/cvelistV5`, Google OSV, and FIRST EPSS with automatic local persistence.
- Full-Context Detail Drawer: Displays CVSS v3/v2, EPSS percentile, CISA KEV status, exact Google OSV affected/fixed version ranges, tiered PoC evidence chain (Tier 1 CISA KEV -> Tier 2 Nuclei/Exploit-DB -> Tier 3 PoC-in-GitHub), plus direct links to launch SOAR response or generate AI rules.

#### 4. PoC Evidence Chain & Exploits / CISA KEV
- Dedicated view focused on vulnerabilities with public exploits or confirmed in-the-wild exploitation (41,914+ records), filterable by CISA KEV, Exploit-DB, Nuclei, GitHub PoC tiers, and OSV ecosystems.

#### 5. Vendors & OSV Ecosystem Risk
- Vendor Risk Treemap: High-contrast 7-step diverging risk heat map (high-risk ratio from red to green) where tile area represents vulnerability volume. Supports All/Day/Week/Month/Quarter/Year ranges, metric switching (Total / Critical+High / KEV / Public PoC), hiding `Unknown`, Top 40/60/100 toggles, live summary cards, and click-to-drill-down.
- OSV Ecosystem Breakdown: Aggregates impacted vulnerabilities across `npm`, `PyPI`, `Go`, `Maven`, `NuGet`, `Packagist`, `RubyGems`, and `crates.io`.

#### 6. Alert Subscriptions & Multi-Channel Dispatch
- Supports DingTalk, Feishu (Lark), WeCom, SMS, and Email channels.
- Custom trigger conditions (Critical only, CISA KEV, EPSS threshold, specific vendors/components), one-click test delivery, and full `alert_logs` audit history.

---

### 02 Incident Response & SOAR

#### 7. SOAR Incident Response War Room
- Incident Creation: Quick launch by CVE-ID or full launch modal supporting custom security incidents, severity, SLA hours, incident lead, and playbook selection.
- Visual Playbook Orchestration:
  - Add, enable/disable, and reorder execution steps across 5 real action types: Role-Based Task Assignment (`role_assign`), Enterprise Asset Collision (`asset_match`), 3-Stage AI Rule Binding (`ai_rule_bind`), IM Group Webhook Notification (`im_webhook`), and External HTTP/REST API Callback (`http_callback`).
  - Role & Assignee Binding: Every step supports targeting standard operational roles (L1 On-Call, L2 Security, Product R&D, Business Ops, App Dev, Security Lead, or custom roles) and/or specific staff members. Execution automatically creates work orders for on-call staff, injects real `@` mentions in Feishu/DingTalk/WeCom cards, and passes `{{target_role}}`, `{{assignees}}`, `{{assignee_phones}}`, and `{{assignee_emails}}` to external Jira/ITSM/WAF APIs.
  - 100% Real Execution & Step Audit: Dry-run simulation is disabled by default; every webhook and API step performs real HTTP requests and logs `OK/FAILED/SKIPPED`, latency (ms), and actual HTTP status/response.
- Responder & On-Call Directory: Manage staff names, roles, business units, phone numbers, emails, IM user IDs, and on-call toggles.
- Enterprise Asset Inventory (CMDB) & Work-Order Closure: Automatically matches impacted hosts/components upon incident launch, tracks work-order lifecycle (Unclaimed -> Claimed -> WAF Virtual Patch -> Patched -> Verified), supports full detail modals, and resets verified state if an incident is reopened.
- 3-Stage AI Rule Cards & Real-Time SSE Timeline: Groups linked rules into `01 Detection -> 02 Protection -> 03 Security Monitoring` cards with applicable products; streams live operational timelines over Redis Pub/Sub + SSE.

---

### 03 Detection, Defense & Telemetry

#### 8. AI Defense Studio
- Connects to DeepSeek, OpenAI, Qwen, Google Gemini, local Ollama, or any OpenAI-compatible endpoint.
- Per-channel enable/disable switches, unified API URL and key configuration, live connectivity testing with categorized error diagnostics (401/402/404/429/timeout/unreachable).
- Batch sequential task queue supporting ModSecurity WAF virtual patches, Suricata/Snort IDS rules, harmless Nuclei YAML templates, Sigma SIEM log rules, and Python compliance audit scripts, with live `PENDING/RUNNING/OK/REUSED/FAILED` status tracking.
- Automatic local rule persistence and deduplication by CVE + rule type to avoid redundant token usage.

#### 9. Data Source Configuration & Sync Center
- Manage all 7 official feeds and custom data sources with Cron schedules, enable toggles, manual sync triggers, and `sync_logs` audit history.

#### 10. Authentication, Security Audit & Live System Telemetry
- Real account registration and login with server-side SVG CAPTCHA, salted `scrypt` password hashing, SHA-256 session tokens, and `login_audit_logs`.
- Bottom-left live telemetry widget polling CPU usage, memory usage, database storage size, and active online users every 10 seconds.

---

## 2. Official Data Sources & Scale

All data is synced directly from official upstream feeds and public security media with zero mock data, joined via `cve_id`:

| Source | Official Repository / Feed | Coverage | Verified Volume |
| :--- | :--- | :--- | :--- |
| CVEProject/cvelistV5 | `https://github.com/CVEProject/cvelistV5` | Full CVE master records (1999–present), CVSS v3/v2, CWE, vendors & products | 424,661 CVEs (1999–2026) |
| Google OSV | `https://github.com/google/osv.dev` | Exact affected and fixed package version ranges across 8 ecosystems | 65,799 deduplicated ranges |
| CISA KEV | `https://www.cisa.gov/known-exploited-vulnerabilities-catalog` | Confirmed Known Exploited Vulnerabilities catalog | 1,821 KEV records |
| FIRST EPSS | `https://www.first.org/epss/` | 30-day exploitation probability and percentile scoring | 423,977 live scores |
| Exploit-DB | `https://gitlab.com/exploit-database/exploitdb` | Verified public exploit index mapping | 33,237 mappings |
| Nuclei Templates | `https://github.com/projectdiscovery/nuclei-templates` | Official harmless automated detection YAML templates | 4,955 templates |
| PoC-in-GitHub | `https://github.com/nomi-sec/PoC-in-GitHub` | Public GitHub PoC/EXP repository index | 19,133 public PoCs |
| Security Media RSS (8 Feeds) | BleepingComputer / THN / Wiz / Google Cloud / Reddit / Ars / Wired | Real-time media hype signals and automatic CVE extraction | Incremental scheduled sync |

---

## 3. Architecture & Directory Structure

```mermaid
flowchart LR
  User["Browser (React 19 + TypeScript + Tailwind v4 + ECharts 5)"] --> Nginx["Nginx 1.27 (:8080 Dynamic DNS Proxy)"]
  Nginx -->|/api/*| Backend["TIP Backend (Node.js 22 + Express 5 :3001)"]
  Nginx -->|/soar/* (SSE)| SoarAPI["SOAR API (Python 3.11 + FastAPI :8000)"]
  Backend --> PG["PostgreSQL 16 (:5432 Unified DB)"]
  SoarAPI --> PG
  SoarAPI <-->|Pub/Sub & Broker| Redis["Redis 7 (:6379)"]
  SoarWorker["SOAR Worker (Celery + Beat SLA Checks)"] <--> Redis
  SoarWorker --> PG
  Ingest["7-Source Sync Engine (real_ingest.py)"] -->|Full/Incremental Ingest| PG
  Backend -->|AI Rules & Triage| LLM["DeepSeek / OpenAI / Qwen / Gemini / Ollama"]
  Backend -->|Alert Dispatch| AlertCh["DingTalk / Feishu / WeCom / SMS / Email"]
  SoarAPI -->|Playbook Webhooks & APIs| ExtSys["IM Webhooks / Jira / ITSM / WAF"]
```

```text
vulnlens-tip/
├── docker-compose.yml           # 6-container stack (PG16 + Redis7 + Backend + SOAR API + Worker + Frontend)
├── Dockerfile.backend           # Node.js 22 TIP backend image
├── Dockerfile.frontend          # Vite build + Nginx 1.27 static hosting & dynamic DNS reverse proxy
├── nginx.conf                   # Routing, /api and /soar proxy, SSE unbuffered streaming & security headers
├── public/
│   └── favicon.svg              # Vector brand icon
├── server/                      # TIP Backend (Node.js 22 / Express 5)
│   ├── db.js                    # PostgreSQL pool & schema initialization
│   ├── index.js                 # Express 5 REST API (with dashboard TTL cache)
│   ├── sync/
│   │   ├── real_ingest.py       # 7-source full/staged ingestion script (Python stdlib only)
│   │   └── runSync.js           # Sync scheduler & status tracker
│   └── services/
│       ├── hotIntelEngine.js    # 8-feed RSS ingestion, 99-component whitelist, scoring & AI triage
│       ├── aiRuleEngine.js      # AI defense rule generation & local cache
│       ├── alertEngine.js       # 5-channel high-risk alert engine
│       ├── authService.js       # Auth, SVG CAPTCHA, sessions & audit logs
│       ├── liveCveLookup.js     # Real-time upstream CVE backfill
│       └── securityGuard.js     # SSRF protection, secret masking & admin auth middleware
├── soar/                        # SOAR Engine (Python 3.11 / FastAPI / Celery)
│   ├── Dockerfile               # Layered dependency-cached image
│   └── src/secops_soar/
│       ├── api/                 # Incidents, work orders, assets, responders, playbooks & SSE endpoints
│       ├── application/
│       │   ├── playbook_executor.py     # Real playbook executor (roles, CMDB, IM @mentions, HTTP callbacks)
│       │   ├── timeline_service.py      # Redis Pub/Sub + SSE live timeline service
│       │   └── battle_report_service.py # Multi-platform incident report renderer & dispatcher
│       ├── adapters/im/         # Feishu Card 2.0 / DingTalk ActionCard / WeCom adapters
│       └── infrastructure/      # PostgreSQL ORM models & Celery Beat SLA patrol
└── src/                         # Unified Frontend (React 19 / TypeScript / Tailwind v4 / ECharts 5)
    ├── App.tsx                  # 3-stage grouped sidebar, global search, live clock & telemetry widget
    ├── api.ts                   # TIP + SOAR API client
    └── components/
        ├── ExecutiveDashboardView.tsx # Executive Posture & Ops Command
        ├── HotIntelView.tsx           # Hot Threat Intel Radar
        ├── DashboardView.tsx          # Vulnerability Trends & Analytics
        ├── VulnLibraryView.tsx        # Full Vulnerability Library
        ├── VulnDetailDrawer.tsx       # CVE Detail Drawer (OSV ranges + PoC chain + one-click SOAR)
        ├── SoarCenterView.tsx         # SOAR War Room (work orders, CMDB, 3-stage rules, SSE timeline)
        ├── SoarPlaybookManager.tsx    # Playbook step editor & responder directory
        ├── VendorsView.tsx            # Vendor Risk Treemap & OSV ecosystems
        ├── AlertsView.tsx             # 5-channel alert subscriptions
        ├── AiStudioView.tsx           # AI Defense Studio
        ├── SyncCenterView.tsx         # Data source configuration & sync center
        ├── AuthModal.tsx              # Login & registration modal
        └── SecurityAuditView.tsx      # Account list & login audit logs
```

---

## 4. Quick Start

### Prerequisites
- Docker & Docker Compose (runs PostgreSQL 16, Redis 7, TIP Backend, SOAR API/Worker, and Frontend)
- Python 3.9+, `curl`, `git` (only needed to run `real_ingest.py`; uses Python standard library only, zero pip dependencies)
- Outbound network access to GitHub, CISA, FIRST, and Google OSV static feeds

### 1. Start the 6-Container Stack
```bash
git clone https://github.com/madman4/vulnlens-tip.git
cd vulnlens-tip
docker compose up -d --build
```

Once containers are healthy (~20–40 seconds; schemas, default admin account, sample assets, and default SOAR playbook are initialized automatically):
- Web Console: `http://localhost:8080`
- TIP Backend Health: `http://127.0.0.1:3001/api/health`
- SOAR Engine Health: `http://localhost:8080/soar/health/live`
- PostgreSQL: `127.0.0.1:5432` (default DB `vulnhub`, user/password `vulnhub` / `vulnhub123`)

### 2. Sync All 7 Official Vulnerability Feeds
On a fresh deployment the CVE table starts empty. Run the sync script from the repository root to ingest all 7 official feeds (downloaded archives are cached in `data/feeds/`, excluded via `.gitignore`):
```bash
python3 server/sync/real_ingest.py --stage all
```
You can also refresh individual stages (`all`, `cvelist`, `kev`, `epss`, `edb`, `nuclei`, `poc_github`, `osv`, `finalize`):
```bash
python3 server/sync/real_ingest.py --stage kev
python3 server/sync/real_ingest.py --stage epss
python3 server/sync/real_ingest.py --stage nuclei
python3 server/sync/real_ingest.py --stage poc_github
python3 server/sync/real_ingest.py --stage osv
python3 server/sync/real_ingest.py --stage finalize
```
> Tip: Pass `--force-download` to bypass local cache and fetch fresh upstream archives.

### 3. Default Credentials & Configuration
- Default admin account: `admin` / `Admin@2026`
- Register additional users via the top-right Login/Register menu (SVG CAPTCHA + login audit).
- Configure real Feishu/DingTalk/WeCom webhooks or external ITSM APIs under SOAR War Room -> Playbook Orchestration to enable live notifications and callbacks.

---

## 5. Environment Variables (Optional)

Create a `.env` file alongside `docker-compose.yml` for production customization:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | PostgreSQL credentials and database name | `vulnhub` / `vulnhub123` / `vulnhub` |
| `WEB_PORT` / `API_PORT` / `PG_PORT` | Host port mappings for Nginx, TIP API, and PostgreSQL | `8080` / `3001` / `5432` |
| `SOAR_IM_DRY_RUN` | Enable SOAR IM dry-run mode (`false` recommended for real dispatch) | `false` |
| `ADMIN_API_TOKEN` | When set, write endpoints require `Authorization: Bearer <token>` | Unset (local intranet mode) |
| `CORS_ORIGINS` | Allowed CORS origins (comma-separated) | `http://localhost:8080,http://127.0.0.1:8080` |

---

## 6. Security Design Highlights

- SQL Injection Prevention: 100% parameterized queries (`pg` `$1, $2...` and SQLAlchemy bound parameters).
- SSRF Protection: All outbound requests (AI providers, alert webhooks, custom feeds, SOAR webhooks and HTTP callbacks) block cloud metadata endpoints (`169.254.169.254`, link-local IPs) and unsafe schemes.
- Secret Protection: AI API keys and webhook secrets are masked before returning to the frontend; changing an AI base URL never reuses stored keys for connectivity tests.
- XSS & Clickjacking Hardening: External URLs are validated via `safeUrl.ts` (blocking `javascript:` and `data:`), and Nginx sets `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy`.
- Minimal Port Exposure: PostgreSQL, Redis, TIP API, and SOAR API bind internally or to `127.0.0.1`, exposed only through Nginx.

---

## 7. Roadmap

- [x] SOAR Incident Response & Playbook Orchestration: Built-in War Room, CMDB asset collision, role-based step assignment, real IM webhook `@` mentions, and external HTTP API callbacks.
- [x] Security Media Intelligence & Hot Vulnerability Ranking: 8 real-time security media RSS feeds combined with click heat, exploit ease, CISA KEV/EPSS, and AI triage.
- [x] Heat-Driven Emergency Ticker: Top dashboard ticker dynamically prioritizes high-heat, low-difficulty enterprise vulnerabilities.
- [x] Enterprise Component Focus (Noise Reduction): Built-in 99-component enterprise whitelist filtering out long-tail plugin noise.
- [ ] Automated External CMDB / Cloud / K8s SBOM Sync: Scheduled inventory sync for minute-level vulnerability impact mapping.
- [ ] One-Click WAF / IDS / SIEM Policy Deployment & Rollback: Direct management-plane integration for canary rollout and hit monitoring of AI-generated rules.

---

## 8. Upstream Data Licensing & Disclaimer

### 1. Upstream Data Attribution
This repository does not bundle, host, or redistribute any upstream vulnerability datasets or exploit code (PoC/EXP). All data is synced locally by the operator directly from official public feeds. Copyright and license terms belong to each respective upstream provider:

| Source | Publisher | License / Terms | Integration Scope |
| :--- | :--- | :--- | :--- |
| CVEProject/cvelistV5 | CVE Program / MITRE | [CVE Terms of Use](https://www.cve.org/Legal/TermsOfUse) | Publicly free for commercial and non-commercial use; retains standard CVE IDs and attribution |
| CISA KEV | U.S. CISA | Public Domain | References official KEV status and due dates |
| Google OSV | Google (`osv.dev`) | CC-BY-4.0 (data) | Attributes affected/fixed version ranges to Google OSV |
| FIRST EPSS | FIRST.org | [EPSS Terms of Use](https://www.first.org/epss/) | Retains attribution; used for risk prioritization |
| Nuclei Templates | ProjectDiscovery | MIT License | Indexes CVE metadata and official links only; does not redistribute template source |
| Exploit-DB | OffSec | GPL v2/v3 (scripts) | Parses `files_exploits.csv` metadata and links only; does not host exploit scripts |
| PoC-in-GitHub | `nomi-sec` & authors | Per-repository licenses | Indexes CVE-ID and GitHub repository links only; does not host third-party PoC code |

### 2. Compliance & Disclaimer
1. Authorized Defensive Use Only: This platform is intended strictly for enterprise defensive vulnerability management, asset risk assessment, incident response orchestration, and security rule engineering. Indexed PoC/EXP references, detection templates, and AI-generated scripts must only be used on systems where explicit written authorization has been obtained. Users are solely responsible for compliance with applicable laws and regulations.
2. Provided As-Is: All vulnerability data, scores (CVSS/EPSS), media summaries, and version ranges are automatically synced from public upstream sources and may contain delays or upstream discrepancies. No warranty of completeness or absolute accuracy is implied.
3. Mandatory Review Before Production Rollout: AI-generated WAF/Suricata/Nuclei/Sigma/Python artifacts and SOAR automated callbacks must undergo human review and canary testing before production deployment to prevent false positives or service disruption.
