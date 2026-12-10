# VulnLens TIP — 企业级全量漏洞情报与威胁态势平台

> **VulnLens Threat Intelligence & Posture Platform**

**VulnLens TIP** 是一款参考 **阿里云漏洞库 (AVD)**、**Flashpoint Ignite** 视觉交互打造的企业级漏洞情报管理、威胁态势分析、情报订阅、高危预警与AI防护规则生成平台，主要解决企业级跟踪互联网高危漏洞情报信息，指导开展漏洞应急工作，让日常运营工作变被动为主动。

系统采用 **7 大官方开源漏洞数据源**，基于 Git 仓库增量同步 + 官方静态 CSV/JSON/ZIP 直链，**零 API Key 门槛、无请求频率限制**，全部以标准 `CVE-ID` 主键一键关联入库 PostgreSQL 16，开箱即用。

---

## 一、核心功能一览

### 1. 漏洞态势大盘 (Vulnerability Intelligence Dashboard)
- **应急高危跑马灯**：实时滚动提示近期高危 / CISA KEV 在野利用漏洞，悬停暂停、点击直达详情。
- **固定核心 KPI 卡片**：历史全库漏洞总数、当前自然年（2026）累计、每日实际新增高/超危、每日实际更新漏洞数、CISA KEV & 公开 PoC 统计。
- **动态时间维度切换**：支持按 **日 / 周 / 月 / 季度 / 年度** 切换统计口径，自动联动下方分析图表。
- **全量历史趋势大盘**：展示 1999 年至今的总体趋势与等级堆叠曲线，内置底部可拖拽缩放时间轴（`dataZoom`）与鼠标滚轮缩放，并标注 2024 年 8 月 NVD 积压清理与重点 CNA 批量放号突增口径说明。
- **三环概览 + 扁平化三维度交叉韦恩图**：直观统计 `Pre-NVD 待补全`、`新增`、`更新` 及 `可修复 (Solvable) × 公开利用 (Exploit) × 远程利用 (Remote)` 交叉态势，点击任意区域直接下钻筛选。
- **月度优先处置高危态势表 & 多维度指标分布**：包含 CVSS V3、CVSS V2、EPSS 利用概率、PoC 证据链层级、漏洞等级、CWE 与 OSV 生态分布。

<img src="./docs/screenshots/01-dashboard.jpg" alt="漏洞态势大盘" width="100%" />

### 2. 全局秒搜与漏洞情报库
- 支持 `Cmd / Ctrl + K` 快捷唤起全局即时搜索（按 CVE-ID、厂商、组件、CWE、关键词检索），支持 **日 / 周 / 月 / 年度（含具体年份/月份/自然周/单日选择器）** 与 **热门厂商 / 全部厂商** 组合筛选，并实时展示 **7 张筛选统计 KPI 卡片**（总数、超危、高危、中危、低危、CISA KEV、含公开 PoC）。
- **实时回源补全**：搜索任意标准 `CVE-YYYY-NNNN+` 编号时，若本地库尚未收录，后端自动实时查询 `CVEProject/cvelistV5`、Google OSV 与 FIRST EPSS 并自动入库展示。
- **全维度详情抽屉**：展示 CVSS V3/V2 评分、EPSS 利用概率、CISA KEV 标记、**Google OSV 精准受影响版本区间**、以及按实战可信度分层的 **PoC 证据链**（Tier 1 CISA KEV → Tier 2 Nuclei/Exploit-DB → Tier 3 PoC-in-GitHub）。

<img src="./docs/screenshots/02-vuln-library.jpg" alt="全量漏洞情报库" width="100%" />

### 3. 厂商与技术生态风险 (Vendors & OSV)
- **Finviz 风格厂商漏洞热力图 (Treemap)**：深碳灰底框 + 7 级高/超危占比发散色阶（红高危 → 灰中性 → 绿低危），色块面积代表漏洞规模，支持按 **全部 / 日 / 周 / 月 / 季度 / 年度** 与 **漏洞总数 / 超高危 / KEV 在野 / 公开 PoC** 切换维度、一键隐藏 `Unknown` 及切换 `Top 40 / 60 / 100`，顶部右侧实时展示筛选后的风险等级统计，点击色块直接下钻查看该厂商全部 CVE。
- **OSV 开源生态分布**：统计 `npm`、`PyPI`、`Go`、`Maven`、`NuGet`、`Packagist`、`RubyGems`、`crates.io` 等生态受影响漏洞规模。

<img src="./docs/screenshots/03-vendors-treemap.jpg" alt="厂商与技术生态风险 Finviz 热力图" width="100%" />

### 4. 高危漏洞预警订阅中心
- 支持 **钉钉、飞书、企业微信、短信、邮件** 5 大通知通道。
- 支持自定义触发条件（如仅推送超危 / CISA KEV / 高 EPSS / 特定厂商或组件）、一键测试推送与完整 `alert_logs` 推送审计。

<img src="./docs/screenshots/04-alerts.png" alt="高危漏洞预警订阅中心" width="100%" />

### 5. AI 安全规则工坊 (AI Defense Studio)
- 支持接入 **DeepSeek、OpenAI、通义千问 (Qwen)、Google Gemini、本地 Ollama** 及任意 OpenAI 兼容接口。
- 每个通道独立启停开关、统一 API/Key 配置框、**实时连通性测试与错误分类诊断**（401/402/404/429/超时/网络不可达）。
- 支持一次勾选多种规则类型（**WAF / ModSecurity、Suricata / Snort IDS、Nuclei YAML 模板、Sigma SIEM 日志规则、Python 自动化合规巡检脚本**），按任务队列依次执行并实时展示 `PENDING / RUNNING / OK / 已入库复用 / FAILED` 状态。
- 生成的规则自动持久化至 PostgreSQL `ai_generated_rules` 表，同一 CVE + 规则类型自动命中缓存复用，避免重复消耗 Token。

<img src="./docs/screenshots/05-ai-studio.jpg" alt="AI 安全规则工坊" width="100%" />

### 6. 数据源配置与维护中心
- 可视化管理 7 大官方数据源与自定义源，支持 Cron 同步周期配置、启停开关、手动触发全量/增量同步及 `sync_logs` 同步历史追踪。

<img src="./docs/screenshots/06-sync-center.jpg" alt="数据源配置与同步维护中心" width="100%" />

### 7. 账号认证、登录审计与实时系统监控
- **真实账号体系**：支持新账号注册与密码登录、服务端动态 SVG 图形验证码、`scrypt` 随机加盐密码存储、SHA-256 令牌会话管理与完整 `login_audit_logs` 访问审计。
- **左下角实时运行监控**：每 10 秒实时采集展示宿主机/容器 **CPU 占用率、内存占用、PostgreSQL 实时磁盘存储大小、当前在线人数**。

---

## 二、7 大官方真实数据源与数据规模

所有数据均直接拉取自官方权威源，**零模拟数据**，通过 `cve_id` 主键关联：

| 数据源 | 官方仓库 / 直链 | 作用维度 | 实测入库规模 |
| :--- | :--- | :--- | :--- |
| **CVEProject / cvelistV5** | `https://github.com/CVEProject/cvelistV5` | 1999 年至今全量 CVE 主表、CVSS V3/V2、CWE、厂商与受影响产品 | **424,661** 条 CVE（1999 ~ 2026） |
| **Google OSV** | `https://github.com/google/osv.dev` | 精准开源组件版本影响区间与修复版本（8 大主流生态） | **65,799** 条去重版本区间 |
| **CISA KEV** | `https://www.cisa.gov/known-exploited-vulnerabilities-catalog` | 美国 CISA 官方确认的在野已利用高危漏洞目录 | **1,821** 条在野利用记录 |
| **FIRST EPSS** | `https://www.first.org/epss/` | 未来 30 天内被实战利用的概率预测与百分位 | **423,977** 条实时评分 |
| **Exploit-DB** | `https://gitlab.com/exploit-database/exploitdb` | 经典漏洞利用代码（EDB）索引关联 | **33,237** 条利用映射 |
| **Nuclei Templates** | `https://github.com/projectdiscovery/nuclei-templates` | ProjectDiscovery 官方无害化自动化检测模板 | **4,955** 条检测模板 |
| **PoC-in-GitHub** | `https://github.com/nomi-sec/PoC-in-GitHub` | GitHub 公开 PoC / EXP 仓库实时汇总 | **19,133** 条公开 PoC |

---

## 三、技术架构与目录结构

```mermaid
flowchart LR
  User["浏览器 (React 19 + TypeScript + Tailwind v4 + ECharts 5)"] --> Nginx["Nginx 1.27 (:8080)"]
  Nginx -->|/api/*| Backend["Node.js 22 + Express 5 (:3001)"]
  Backend --> PG["PostgreSQL 16 (:5432)"]
  Ingest["Python 3 同步引擎 (real_ingest.py)"] -->|7 源解析入库| PG
  Backend -->|AI 规则生成| LLM["DeepSeek / OpenAI / Qwen / Gemini / Ollama"]
  Backend -->|预警推送| Channels["钉钉 / 飞书 / 企微 / 短信 / 邮件"]
```

### 目录结构
```text
vulnlens-tip/
├── docker-compose.yml           # PostgreSQL 16 + Backend + Frontend 容器编排
├── Dockerfile.backend           # Node.js 22 后端镜像
├── Dockerfile.frontend          # Vite 构建 + Nginx 1.27 静态托管与反代
├── nginx.conf                   # Nginx 路由、API 反向代理与安全响应头
├── server/
│   ├── db.js                    # PostgreSQL 连接池与全量表结构初始化
│   ├── index.js                 # Express 5 REST API 入口
│   ├── sync/
│   │   ├── real_ingest.py       # 7 大官方数据源全量/分阶段解析入库脚本
│   │   └── runSync.js           # 同步任务调度与状态记录
│   └── services/
│       ├── aiRuleEngine.js      # AI 安全规则生成与数据库缓存引擎
│       ├── alertEngine.js       # 5 通道高危预警分发引擎
│       ├── authService.js       # 账号认证、SVG 验证码、会话与审计服务
│       ├── liveCveLookup.js     # 缺失 CVE 实时回源查询与自动入库
│       └── securityGuard.js     # SSRF 防护、密钥脱敏、管理鉴权中间件
└── src/
    ├── App.tsx                  # 主布局、全局搜索、实时时钟与系统监控卡片
    ├── api.ts                   # 前端 API 客户端封装
    ├── types.ts                 # TypeScript 类型定义
    └── components/
        ├── DashboardView.tsx    # 态势大盘（趋势图、三环图、韦恩图、扇形图）
        ├── VulnLibraryView.tsx  # 漏洞情报库与多维检索列表
        ├── VulnDetailDrawer.tsx # 漏洞详情抽屉（OSV 版本区间 + PoC 证据链）
        ├── VendorsView.tsx      # Finviz 风格厂商风险热力树图 + OSV 生态
        ├── AlertsView.tsx       # 5 通道高危预警订阅管理
        ├── AiStudioView.tsx     # AI 规则工坊（批量任务队列 + 通道配置）
        ├── SyncCenterView.tsx   # 数据源配置与同步维护中心
        ├── AuthModal.tsx        # 账号登录与注册弹窗
        └── SecurityAuditView.tsx# 账号清单与登录访问安全审计日志
```

---

## 四、快速开始（部署与使用）

### 环境要求
- **Docker & Docker Compose**（用于一键启动 PostgreSQL 16 + 后端 + 前端）
- **Python 3.9+、`curl`、`git`**（仅用于首次及后续执行 7 源数据同步脚本 `real_ingest.py`，**仅使用 Python 标准库，无需安装任何第三方 pip 包**）
- 能访问 GitHub / CISA / FIRST / Google OSV 静态下载链路的网络环境

### 1. 一键启动容器服务
```bash
git clone https://github.com/madman4/vulnlens-tip.git
cd vulnlens-tip
docker compose up -d --build
```

等待容器构建并健康启动（约 15~30 秒，backend 会自动在 PostgreSQL 中初始化全部表结构与默认管理员账号），访问：
- **Web 控制台**：`http://localhost:8080`
- **后端健康检查**：`http://127.0.0.1:3001/api/health`
- **PostgreSQL**：`127.0.0.1:5432`（默认库 `vulnhub`，用户/密码 `vulnhub` / `vulnhub123`）

### 2. 同步 7 大官方真实漏洞数据
首次部署完成时数据库为空（页面可正常访问，但漏洞数为 0）。在项目根目录直接执行全量同步脚本即可自动拉取并入库全部 7 个官方源（缓存至本地 `data/feeds/`，已加入 `.gitignore`）：
```bash
python3 server/sync/real_ingest.py --stage all
```
也支持按阶段单独增量刷新（可选阶段：`all`、`cvelist`、`kev`、`epss`、`edb`、`nuclei`、`poc_github`、`osv`、`finalize`）：
```bash
python3 server/sync/real_ingest.py --stage kev
python3 server/sync/real_ingest.py --stage epss
python3 server/sync/real_ingest.py --stage nuclei
python3 server/sync/real_ingest.py --stage poc_github
python3 server/sync/real_ingest.py --stage osv
python3 server/sync/real_ingest.py --stage finalize
```
> 提示：如需强制忽略本地缓存重新下载官方最新压缩包，可追加 `--force-download` 参数。

### 3. 默认账号与注册
- 初始管理员账号：`admin` / `Admin@2026`
- 可在右上角点击 **「登录 / 注册」** 直接注册新账号（含图形验证码与审计日志记录）。

---

## 五、环境变量配置（可选）

生产环境部署时可在 `docker-compose.yml` 同级目录创建 `.env` 文件配置以下项：

| 变量名 | 说明 | 默认值 |
| :--- | :--- | :--- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | PostgreSQL 账号、密码与库名 | `vulnhub` / `vulnhub123` / `vulnhub` |
| `WEB_PORT` / `API_PORT` / `PG_PORT` | 前端、后端、数据库宿主机映射端口 | `8080` / `3001` / `5432` |
| `ADMIN_API_TOKEN` | 开启后，修改数据源/预警/AI 通道等写接口需携带 `Authorization: Bearer <token>` | 未设置（本地内网免密模式） |
| `CORS_ORIGINS` | 允许跨域访问的前端 Origin 列表（逗号分隔） | `http://localhost:8080,http://127.0.0.1:8080` |

---

## 六、安全设计要点

- **防 SQL 注入**：全库查询 100% 采用 `pg` 参数化绑定（`$1, $2...`），严禁拼接用户输入。
- **防 SSRF 攻击**：所有对外请求（AI 接口、预警 Webhook、自定义数据源）均通过 `assertSafeOutboundUrl` 拦截内网 IP / 云元数据地址（`169.254.169.254` 等）。
- **防密钥外带与泄露**：AI API Key、预警 Webhook Secret 返回前端前强制掩码脱敏；修改 AI Base URL 时禁止复用已存密钥发起测试请求。
- **防 XSS 与点击劫持**：外部链接统一经 `safeUrl.ts` 校验协议（拦截 `javascript:` / `data:`），Nginx 启用 `X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy` 等安全响应头。
- **最小端口暴露**：PostgreSQL 与后端 API 默认仅绑定 `127.0.0.1`，对外统一由 Nginx 暴露。

---

## 七、后续规划 (Roadmap)

- [ ] **对接应急响应与工单系统**：打通 Jira、ServiceNow、飞书/钉钉审批及企业内部 ITSM / SOAR 平台，支持从高危漏洞详情或预警策略一键创建处置工单，追踪修复 SLA 与闭环状态。
- [ ] **互联网媒体舆情接入与「漏洞炒作热度排行」**：对接安全社区、社交媒体与主流安全资讯源，结合讨论频次、传播增速与在野利用情报构建综合热度评分，为漏洞情报新增「炒作热度排行」维度。
- [ ] **应急跑马灯按热度智能驱动**：升级大盘顶部应急高危跑马灯，支持按「舆情热度 + CISA KEV + EPSS」综合权重动态排序与置顶展示，第一时间聚焦全网最受关注的应急漏洞。
- [ ] **企业常用应用与组件聚焦（降噪视图）**：内置并支持自定义企业常用资产白名单（如 Nginx、Tomcat、Spring、K8s、Windows、主流数据库与办公中间件等），一键过滤冷门 WordPress 插件等长尾噪音，专注高价值业务组件风险。

---

## 八、数据源开源许可说明与免责声明

### 1. 上游数据源许可与归属声明
本项目本身**不在代码仓库中打包、托管或分发任何上游漏洞数据集或漏洞利用代码（PoC / EXP）**，所有数据均由部署方自行通过官方公开接口同步至本地数据库。各上游数据源的版权与许可归原发布方所有，使用与二次分发请遵守对应协议：

| 数据源 | 发布机构 | 适用协议 / 条款 | 本项目集成方式与合规说明 |
| :--- | :--- | :--- | :--- |
| **CVEProject / cvelistV5** | CVE Program / MITRE | [CVE Terms of Use](https://www.cve.org/Legal/TermsOfUse) | 公开免费、允许商业与非商业使用，保留标准 CVE 编号与归属 |
| **CISA KEV** | 美国网络安全和基础设施安全局 (CISA) | Public Domain（公共领域） | 无版权限制，直接引用在野利用状态与到期日期 |
| **Google OSV** | Google (`osv.dev`) | **CC-BY-4.0**（数据） | 遵循署名义务，明确标注受影响版本区间来源于 Google OSV |
| **FIRST EPSS** | FIRST.org | [EPSS Terms of Use](https://www.first.org/epss/) | 遵循来源署名要求，仅用于风险优先级辅助评估 |
| **Nuclei Templates** | ProjectDiscovery | **MIT License** | 仅索引 CVE 关联元数据与官方仓库链接，不打包分发模板源码 |
| **Exploit-DB** | OffSec | GPL v2/v3（仓库脚本） | **仅解析 `files_exploits.csv` 索引映射与外链**，不托管、不分发利用脚本 |
| **PoC-in-GitHub** | `nomi-sec` 及各 GitHub 作者 | 各上游仓库独立协议 | **仅提取 CVE-ID 与 GitHub 仓库链接元数据**，不托管任何第三方 PoC 代码 |

### 2. 合法合规使用与免责条款
1. **仅限防御与授权用途**：本项目定位为**企业防御性漏洞情报管理、资产风险评估与安全规则生成平台**。平台中索引的外部 PoC/EXP 链接、无害化检测模板及 AI 生成的防护/巡检脚本，**仅限用于已获得明确书面授权的自身网络与信息系统安全防御、漏洞修复验证及合规审计**，严禁用于任何未经授权的扫描、渗透测试或恶意攻击行为。任何违反《中华人民共和国网络安全法》《数据安全法》《网络产品安全漏洞管理规定》或当地法律法规的行为，均由使用者自行承担全部法律责任，项目作者不承担任何连带责任。
2. **数据按现状（AS-IS）提供**：所有漏洞情报、评分（CVSS / EPSS）与版本区间均自动同步自上游公开源，可能存在延迟、上游口径调整或信息不完整的情况，本项目不对数据的绝对准确性、完整性或适用性作任何明示或暗示担保。
3. **AI 生成规则的灰度验证要求**：AI 规则工坊生成的 WAF / Suricata / Nuclei / Sigma / Python 脚本仅作为安全运营辅助参考，**在生产环境上线前务必经过人工复核与灰度测试**，避免因规则误报、误拦截或语法差异影响业务可用性。
4. **品牌与商标独立声明**：本项目部分界面交互灵感参考了业界优秀安全与金融可视化产品（如阿里云 AVD、Flashpoint Ignite、Finviz），但与上述任何公司或产品均**无任何隶属、授权或背书关系**。
