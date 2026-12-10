# VulnLens TIP — 系统架构、数据结构与应用框架设计

## 1. 总体前后端与容器化架构

```mermaid
flowchart LR
  User["安全运营 / 研发人员"] --> FE["Frontend Container\nNginx + React 19 + TS + ECharts\n:8080"]
  FE -->|"/api/* 反向代理"| BE["Backend API Container\nNode.js 22 + Express 5\n:3001"]

  subgraph CoreServices["后端核心业务模块"]
    BE --> SyncEng["多源同步引擎\n(Git / Static JSON / CSV)"]
    BE --> AlertEng["高危预警分发引擎\n(钉钉 / 飞书 / 企微 / 短信 / 邮件)"]
    BE --> AIEng["AI 规则生成引擎\n(OpenAI 兼容 / DeepSeek / 通义 / Ollama)"]
  end

  BE -->|"node-postgres 连接池"| PG[("PostgreSQL 16 Container\n主业务库 + JSONB + GIN 索引\n:5432")]

  SyncEng -.-> Ext1["cvelistV5 / OSV / CISA KEV\nFIRST EPSS / EDB / Nuclei / GitHub PoC"]
  AlertEng -.-> Ext2["钉钉 / 飞书 / 企业微信 Webhook\nSMTP / SMS 网关"]
  AIEng -.-> Ext3["大模型 API / 本地 Ollama"]
```

---

## 2. 应用技术框架选型

| 层级 | 技术栈 | 说明 |
| :--- | :--- | :--- |
| **前端展示层** | React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + ECharts 5 + Lucide | 响应式企业安全态势 UI，支持 SVG 交互韦恩图、多维扇形/趋势图、`⌘K` 全局检索 |
| **Web 网关层** | Nginx 1.27 Alpine | 静态资源 Gzip 缓存 + `/api/` 反向代理至后端容器 |
| **后端应用层** | Node.js 22 LTS + Express 5 + `pg` (node-postgres) | 异步非阻塞 I/O，模块化 REST API、同步调度、告警签名分发、AI 流式/结构化调用 |
| **数据持久层** | PostgreSQL 16 Alpine | 强事务 ACID、JSONB 灵活存储（通道配置/参考链接/数据源血缘）、复合索引与全文检索 |
| **容器编排层** | Docker + Docker Compose | 一键拉起 `postgres`、`backend`、`frontend` 三容器，健康检查与卷持久化 |

---

## 3. PostgreSQL 数据结构设计（10 张核心表）

```mermaid
erDiagram
  vulnerabilities ||--o{ osv_affected : "cve_id"
  vulnerabilities ||--o{ poc_evidences : "cve_id"
  vulnerabilities ||--o{ ai_generated_rules : "cve_id"
  sync_sources ||--o{ sync_logs : "source_id"
  alert_subscriptions ||--o{ alert_logs : "subscription_id"
  alert_channels ||--o{ alert_logs : "channel_id"
  ai_channels ||--o{ ai_generated_rules : "ai_channel_id"
```

### 核心数据表清单
1. **`vulnerabilities`（漏洞全量主表，主键 `cve_id`）**
   - 标识与描述：`cve_id (PK)`, `avd_id`, `title`, `description`, `cwe_id`, `cwe_name`, `vendor`, `product`, `ecosystem`
   - 评分与向量：`severity`, `cvss_v3_score`, `cvss_v3_vector`, `cvss_v2_score`, `cvss_v2_vector`
   - 威胁与利用：`is_solvable`, `is_remotely_exploitable`, `has_public_exploit`, `is_kev`, `kev_date_added`, `kev_due_date`, `kev_ransomware`, `epss_score`, `epss_percentile`, `exploit_maturity`, `poc_count`
   - 时间与溯源：`published_date`, `updated_date`, `state`, `remediation`, `references_json (JSONB)`, `sources_json (JSONB)`
2. **`osv_affected`（Google OSV 精准版本区间表）**
   - `id`, `cve_id (FK)`, `osv_id`, `ecosystem`, `package_name`, `introduced_version`, `fixed_version`, `affected_range`
3. **`poc_evidences`（分层 PoC / Exploit 证据链表）**
   - `id`, `cve_id (FK)`, `source` (`CISA KEV`/`Nuclei`/`Exploit-DB`/`PoC-in-GitHub`), `tier (1/2/3)`, `ref_id`, `title`, `url`, `stars`, `verified`, `snippet`, `created_at`
4. **`sync_sources`（数据源配置维护表）**
   - `id (PK)`, `name`, `category`, `sync_method` (`Git 增量同步`/`静态 JSON 直链`/`静态 CSV 直链`/`REST API`), `source_url`, `cron_expr`, `enabled`, `headers_json (JSONB)`, `record_count`, `last_sync_at`, `status`, `description`
5. **`sync_logs`（数据源同步执行日志表）**
   - `id`, `source_id (FK)`, `status`, `fetched_count`, `matched_count`, `message`, `duration_ms`, `created_at`
6. **`alert_channels`（高危预警通知通道表）**
   - `id (PK)`, `name`, `channel_type` (`dingtalk` / `feishu` / `wecom` / `sms` / `email`), `config_json (JSONB)`, `enabled`, `last_test_at`, `last_test_status`, `created_at`
7. **`alert_subscriptions`（高危漏洞预警订阅规则表）**
   - `id (PK)`, `name`, `enabled`, `severities (TEXT[])`, `only_kev`, `only_public_poc`, `min_cvss`, `min_epss`, `vendor_keywords (TEXT[])`, `channel_ids (TEXT[])`, `notify_freq`, `created_at`
8. **`alert_logs`（预警推送历史记录表）**
   - `id`, `subscription_id`, `channel_id`, `channel_type`, `cve_id`, `title`, `status`, `response_detail`, `payload_preview`, `created_at`
9. **`ai_channels`（AI 模型通道配置表）**
   - `id (PK)`, `name`, `provider` (`openai` / `deepseek` / `qwen` / `gemini` / `ollama` / `custom`), `base_url`, `api_key`, `model_name`, `temperature`, `is_default`, `enabled`, `created_at`
10. **`ai_generated_rules`（AI 自动生成的检测/防护规则与脚本仓库）**
    - `id (PK)`, `cve_id`, `ai_channel_id`, `rule_type` (`nuclei` / `waf_modsec` / `suricata` / `python_poc` / `sigma`), `title`, `input_poc`, `generated_code`, `explanation`, `mode` (`live_ai` / `builtin_engine`), `created_at`

---

## 4. 容器化部署说明

- `docker-compose.yml` 定义 3 个服务：
  - `postgres`: `postgres:16-alpine`（挂载持久化卷 `pgdata`，端口 `5432`）
  - `backend`: Node.js 22 API 服务（等待 `postgres` healthy 后自动建表、初始化 1,562 条漏洞数据与默认通道，端口 `3001`）
  - `frontend`: Nginx 托管 React 构建产物并反向代理 `/api` 至 `backend:3001`（对外暴露 **http://localhost:8080**）
