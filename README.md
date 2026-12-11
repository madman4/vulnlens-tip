# VulnLens TIP — 企业级全量漏洞情报、态势感知与应急响应平台

> **VulnLens Threat Intelligence & Posture Platform (TIP + SOAR)**

**VulnLens TIP**是一款融合**全量漏洞情报(TIP)**、**全网高热舆情雷达**、**AI自动规则生成**与**应急响应自动化处置(SOAR)**的一体化企业级安全运营平台。

平台参考**阿里云漏洞库(AVD)**、**Flashpoint Ignite**与**Finviz**视觉交互打造，围绕企业安全运营真实业务流，构建了**「全局态势大盘 → 01 情报监测与预警 → 02 应急响应处置(SOAR) → 03 检测·防护·遥感监控」**全链路闭环，帮助安全团队从被动追洞转向主动应急。

系统底层采用**7大官方开源漏洞数据源 + 8大主流安全媒体实时RSS**，全部以标准`CVE-ID`主键关联入库PostgreSQL 16，结合Redis 7实时推送与Celery异步任务引擎，**零API Key门槛、无请求频率限制、开箱即用**。

---

## 一、全链路核心功能一览

### 0. 全局总览：安全运营与应急态势大盘(Executive Posture & Ops Command)
- **高热应急播报跑马灯**：基于「媒体舆情热度 + 利用难度 + 企业常用组件白名单 + CISA KEV/EPSS」综合权重实时滚动展示最需应急的高危漏洞，支持悬停暂停与一键发起应急。
- **全链路闭环态势总览**：一屏聚合展示**情报监测与预警 → 应急响应处置(SOAR) → 检测·防护·遥感监控**核心指标，包含全库CVE规模、活跃应急事件、工单闭环率、MTTR平均修复时长、AI三阶段规则覆盖度及最新安全媒体速递。
- **快速下钻与一键立案**：大盘直接支持点击高热漏洞一键发起SOAR应急响应，或跳转任意活跃事件作战室跟进处置进度。

<img src="./docs/screenshots/00-executive-dashboard.jpg" alt="安全运营与应急态势大盘" width="100%" />

---

### 01 情报监测与预警

#### 1. 全网热点情报与企业组件应急研判(Hot Intel Radar)
- **降噪聚焦企业通用组件**：内置99个企业高频核心组件白名单（覆盖操作系统内核、Nginx/Tomcat/Spring/WebLogic、MySQL/PostgreSQL/Redis/Kafka/ClickHouse/ES、Docker/Kubernetes/Harbor/Jenkins/GitLab等），自动过滤冷门长尾插件噪音。
- **实时舆情聚合与综合评分**：自动抓取`BleepingComputer`、`The Hacker News`、`Wiz Blog`、`Google Cloud Security`、`Reddit r/netsec`、`Reddit r/cybersecurity`、`Ars Technica`、`Wired`等主流安全媒体RSS，结合页面点击热度、PoC成熟度、网络可达性与EPSS/KEV计算**炒作热度(`hype_score`)**、**利用难度(`exploit_ease_score`)**与**应急优先级(`emergency_score`)**。
- **AI智能研判与一键立案**：支持调用已配置的DeepSeek/OpenAI等大模型对单个高热CVE做实战利用难度与应急建议研判，并支持一键启动SOAR应急响应。

<img src="./docs/screenshots/01-hot-intel.jpg" alt="全网热点情报与企业组件应急研判" width="100%" />

#### 2. 漏洞趋势大盘(Vulnerability Trends Dashboard)
- **固定核心KPI卡片**：历史全库漏洞总数、当前自然年（2026）累计、每日实际新增高/超危、每日实际更新漏洞数、CISA KEV与公开PoC统计。
- **动态时间维度切换**：支持按**日/周/月/季度/年度**切换统计口径，自动联动下方分析图表。
- **1999~2026全量历史趋势大盘**：展示总体趋势与等级堆叠曲线，内置底部可拖拽缩放时间轴(`dataZoom`)与鼠标滚轮缩放，并标注2024年8月NVD积压清理与重点CNA批量放号突增口径说明。
- **三环概览+扁平化三维度交叉韦恩图**：直观统计`Pre-NVD待补全`、`新增`、`更新`及`可修复(Solvable) × 公开利用(Exploit) × 远程利用(Remote)`交叉态势，点击任意区域直接下钻。
- **月度优先处置高危态势表与多维度分布**：包含CVSS V3、CVSS V2、EPSS利用概率、PoC证据链层级、漏洞等级、CWE与OSV生态分布。

<img src="./docs/screenshots/01-dashboard.jpg" alt="漏洞趋势大盘" width="100%" />

#### 3. 全量漏洞情报库与全局秒搜(Vulnerability Library)
- 支持`Cmd/Ctrl+K`快捷唤起全局即时搜索（按CVE-ID、厂商、组件、CWE、关键词检索），支持**日/周/月/年度（含具体年份/月份/自然周/单日选择器）**与**热门厂商/全部厂商**组合筛选，并实时展示**7张筛选统计KPI卡片**（总数、超危、高危、中危、低危、CISA KEV、含公开PoC）。
- **实时回源补全**：搜索任意标准`CVE-YYYY-NNNN+`编号时，若本地库尚未收录，后端自动实时查询`CVEProject/cvelistV5`、Google OSV与FIRST EPSS并自动入库展示。
- **全维度详情抽屉**：展示CVSS V3/V2评分、EPSS利用概率、CISA KEV标记、**Google OSV精准受影响版本区间**、分层**PoC证据链**（Tier 1 CISA KEV → Tier 2 Nuclei/Exploit-DB → Tier 3 PoC-in-GitHub），并支持一键发起SOAR应急响应或跳转AI规则工坊。

<img src="./docs/screenshots/02-vuln-library.jpg" alt="全量漏洞情报库" width="100%" />

#### 4. PoC证据链与实战高危库(Exploits & CISA KEV)
- 聚焦全库已存在公开利用代码或已被CISA KEV确认在野利用的高危漏洞（41,914+条），支持按`CISA KEV`、`Exploit-DB`、`Nuclei`、`GitHub PoC`证据链层级与OSV生态精准筛选。

<img src="./docs/screenshots/02b-poc-kev.jpg" alt="PoC证据链与实战高危库" width="100%" />

#### 5. 厂商与技术生态风险(Vendors & OSV)
- **Finviz风格厂商漏洞热力图(Treemap)**：深碳灰底框+7级高/超危占比发散色阶（红高危 → 灰中性 → 绿低危），色块面积代表漏洞规模，支持按**全部/日/周/月/季度/年度**与**漏洞总数/超高危/KEV在野/公开PoC**切换维度、一键隐藏`Unknown`及切换`Top 40/60/100`，顶部右侧实时展示筛选后的风险等级统计，点击色块直接下钻查看该厂商全部CVE。
- **OSV开源生态分布**：统计`npm`、`PyPI`、`Go`、`Maven`、`NuGet`、`Packagist`、`RubyGems`、`crates.io`等生态受影响漏洞规模。

<img src="./docs/screenshots/03-vendors-treemap.jpg" alt="厂商与技术生态风险Finviz热力图" width="100%" />

#### 6. 高危漏洞预警订阅中心(Alert Subscriptions)
- 支持**钉钉、飞书、企业微信、短信、邮件**5大通知通道。
- 支持自定义触发条件（如仅推送超危/CISA KEV/高EPSS/特定厂商或组件）、一键测试推送与完整`alert_logs`推送审计。

<img src="./docs/screenshots/04-alerts.png" alt="高危漏洞预警订阅中心" width="100%" />

---

### 02 应急响应处置(SOAR)

#### 7. 应急响应与自动化处置指挥台(SOAR War Room)
- **一键发起应急立案**：支持通过CVE编号快捷立案，或点击「启动应急响应」弹出完整立案表单（支持CVE或自定义安全事件、风险等级、SLA时限、应急负责人与编排剧本选择）。
- **可视化应急流程编排(Playbook Orchestration)**：
  - 支持自由增删、启停及上下调整编排节点顺序，内置5类真实执行节点：**按角色派单/人工处置(`role_assign`)**、**企业资产碰撞与值班派单(`asset_match`)**、**自动关联AI三阶段规则(`ai_rule_bind`)**、**IM群Webhook真实推送(`im_webhook`)**、**外部HTTP/REST API回调(`http_callback`)**。
  - **按角色与具体人精细指派**：每个执行节点均可指定**一线值班、二线安全、产研、业务运维、业务开发、安全负责人**等角色（支持自定义角色）或精确勾选具体责任人；执行时自动匹配对应在岗值班人员生成工单、在飞书/钉钉/企业微信群卡片中真实`@`提醒，并将`{{target_role}}`/`{{assignees}}`/`{{assignee_phones}}`/`{{assignee_emails}}`透传给外部Jira/ITSM/WAF接口。
  - **100%真实执行与实录审计**：关闭模拟模式，所有Webhook与外部API均真实发起HTTP请求并记录每步`OK/FAILED/SKIPPED`、耗时(ms)与真实HTTP响应详情，杜绝假成功。
- **人员与值班通讯录**：维护企业各角色与业务线值班人员（姓名、岗位角色、业务线、手机号、邮箱、IM UserID及值班开关），与编排派单、群`@`提醒实时联动。
- **企业资产台账(CMDB)碰撞与工单闭环**：维护企业主机/IP/组件版本/EDR/WAF状态，立案时自动匹配受影响资产并生成处置工单，支持查看工单详情、状态流转（待认领 → 已认领 → WAF虚拟补丁已防护 → 补丁已升级 → 复测已验证）及重启事件自动重置验证态。
- **三阶段AI规则卡片与SSE实时时间线**：作战室将关联规则清晰分为**「01 检测 → 02 防护 → 03 监控安全事件」**三类卡片并标注适用产品；底部通过Redis Pub/Sub + SSE实时推送时间线，凸显时间、责任人与处置进展。

<img src="./docs/screenshots/07-soar-war-room.jpg" alt="应急响应与自动化处置指挥台" width="100%" />

---

### 03 检测·防护·遥感监控

#### 8. AI安全规则工坊(AI Defense Studio)
- 支持接入**DeepSeek、OpenAI、通义千问(Qwen)、Google Gemini、本地Ollama**及任意OpenAI兼容接口。
- 每个通道独立启停开关、统一API/Key配置框、**实时连通性测试与错误分类诊断**（401/402/404/429/超时/网络不可达）。
- 支持一次勾选多种规则类型（**WAF/ModSecurity虚拟补丁、Suricata/Snort IDS流量规则、Nuclei无害资产检测模板、Sigma SIEM日志规则、Python自动化合规巡检脚本**），按任务队列依次执行并实时展示`PENDING/RUNNING/OK/已入库复用/FAILED`状态。
- 生成结果自动归档至本地规则库并与SOAR应急事件自动联动，同一CVE+规则类型自动命中复用，避免重复消耗Token。

<img src="./docs/screenshots/05-ai-studio.jpg" alt="AI安全规则工坊" width="100%" />

#### 9. 数据源配置与同步维护中心(Data Source Management)
- 可视化管理7大官方数据源与自定义源，支持Cron同步周期配置、启停开关、手动触发全量/增量同步及`sync_logs`同步历史追踪。

<img src="./docs/screenshots/06-sync-center.jpg" alt="数据源配置与同步维护中心" width="100%" />

#### 10. 账号认证、登录审计与实时系统监控
- **真实账号体系**：支持新账号注册与密码登录、服务端动态SVG图形验证码、`scrypt`随机加盐密码存储、SHA-256令牌会话管理与完整`login_audit_logs`访问审计。
- **左下角实时运行监控**：每10秒实时采集展示宿主机/容器**CPU占用率、内存占用、数据库实时存储大小、当前在线人数**。

---

## 二、7大官方漏洞源与8大安全媒体舆情源

所有数据均直接拉取自官方权威源与公开安全媒体，**零模拟数据**，通过`cve_id`主键关联：

| 数据源 | 官方仓库/直链 | 作用维度 | 实测入库规模 |
| :--- | :--- | :--- | :--- |
| **CVEProject/cvelistV5** | `https://github.com/CVEProject/cvelistV5` | 1999年至今全量CVE主表、CVSS V3/V2、CWE、厂商与受影响产品 | **424,661**条CVE（1999~2026） |
| **Google OSV** | `https://github.com/google/osv.dev` | 精准开源组件版本影响区间与修复版本（8大主流生态） | **65,799**条去重版本区间 |
| **CISA KEV** | `https://www.cisa.gov/known-exploited-vulnerabilities-catalog` | 美国CISA官方确认的在野已利用高危漏洞目录 | **1,821**条在野利用记录 |
| **FIRST EPSS** | `https://www.first.org/epss/` | 未来30天内被实战利用的概率预测与百分位 | **423,977**条实时评分 |
| **Exploit-DB** | `https://gitlab.com/exploit-database/exploitdb` | 经典漏洞利用代码（EDB）索引关联 | **33,237**条利用映射 |
| **Nuclei Templates** | `https://github.com/projectdiscovery/nuclei-templates` | ProjectDiscovery官方无害化自动化检测模板 | **4,955**条检测模板 |
| **PoC-in-GitHub** | `https://github.com/nomi-sec/PoC-in-GitHub` | GitHub公开PoC/EXP仓库实时汇总 | **19,133**条公开PoC |
| **安全媒体RSS(8源)** | BleepingComputer/THN/Wiz/Google Cloud/Reddit/Ars/Wired | 实时舆情热度提取、CVE自动抽取与炒作趋势分析 | 定时增量拉取 |

---

## 三、技术架构与目录结构

```mermaid
flowchart LR
  User["浏览器(React 19 + TypeScript + Tailwind v4 + ECharts 5)"] --> Nginx["Nginx 1.27(:8080 动态DNS反代)"]
  Nginx -->|/api/*| Backend["TIP Backend(Node.js 22 + Express 5 :3001)"]
  Nginx -->|/soar/* (含SSE)| SoarAPI["SOAR API(Python 3.11 + FastAPI :8000)"]
  Backend --> PG["PostgreSQL 16(:5432 统一数据底座)"]
  SoarAPI --> PG
  SoarAPI <-->|Pub/Sub & Broker| Redis["Redis 7(:6379)"]
  SoarWorker["SOAR Worker(Celery + Beat SLA巡检)"] <--> Redis
  SoarWorker --> PG
  Ingest["7源同步引擎(real_ingest.py)"] -->|全量/增量入库| PG
  Backend -->|AI规则与研判| LLM["DeepSeek/OpenAI/Qwen/Gemini/Ollama"]
  Backend -->|预警订阅| AlertCh["钉钉/飞书/企微/短信/邮件"]
  SoarAPI -->|编排Webhook & 外部API| ExtSys["IM作战群Webhook / Jira / ITSM / WAF"]
```

### 目录结构
```text
vulnlens-tip/
├── docker-compose.yml           # 6容器一体化编排(PG16 + Redis7 + Backend + SOAR API + Worker + Frontend)
├── Dockerfile.backend           # Node.js 22 TIP后端镜像
├── Dockerfile.frontend          # Vite构建 + Nginx 1.27静态托管与动态DNS反代
├── nginx.conf                   # Nginx路由、/api与/soar反代、SSE无缓冲与安全响应头
├── public/
│   └── favicon.svg              # 浏览器矢量品牌图标
├── server/                      # TIP核心后端(Node.js 22 / Express 5)
│   ├── db.js                    # PostgreSQL连接池与全量表结构初始化
│   ├── index.js                 # Express 5 REST API入口(含大盘TTL缓存)
│   ├── sync/
│   │   ├── real_ingest.py       # 7大官方数据源全量/分阶段解析入库脚本
│   │   └── runSync.js           # 同步任务调度与状态记录
│   └── services/
│       ├── hotIntelEngine.js    # 8大安全媒体RSS拉取、99组件白名单、热度评分与AI研判
│       ├── aiRuleEngine.js      # AI安全规则生成与规则库缓存引擎
│       ├── alertEngine.js       # 5通道高危预警分发引擎
│       ├── authService.js       # 账号认证、SVG验证码、会话与审计服务
│       ├── liveCveLookup.js     # 缺失CVE实时回源查询与自动入库
│       └── securityGuard.js     # SSRF防护、密钥脱敏、管理鉴权中间件
├── soar/                        # SOAR应急响应引擎(Python 3.11 / FastAPI / Celery)
│   ├── Dockerfile               # 分层依赖缓存镜像
│   └── src/secops_soar/
│       ├── api/                 # 事件、工单、资产、人员、编排剧本与SSE接口
│       ├── application/
│       │   ├── playbook_executor.py  # 真实编排执行引擎(角色派单/资产碰撞/IM @提醒/API回调)
│       │   ├── timeline_service.py   # Redis Pub/Sub + SSE实时时间线广播
│       │   └── battle_report_service.py # 应急战报渲染与多端分发
│       ├── adapters/im/         # 飞书Card 2.0 / 钉钉ActionCard / 企业微信适配器
│       └── infrastructure/      # PostgreSQL ORM模型与Celery定时SLA巡检
└── src/                         # 统一前端(React 19 / TypeScript / Tailwind v4 / ECharts 5)
    ├── App.tsx                  # 三阶段业务分组侧边栏、全局搜索、实时时钟与系统监控
    ├── api.ts                   # TIP + SOAR全量API客户端封装
    └── components/
        ├── ExecutiveDashboardView.tsx # 全局安全运营与应急态势大盘
        ├── HotIntelView.tsx           # 高热应急情报雷达(舆情+组件降噪+AI研判)
        ├── DashboardView.tsx          # 漏洞趋势大盘(趋势图、三环图、韦恩图、扇形图)
        ├── VulnLibraryView.tsx        # 全量漏洞情报库与多维检索列表
        ├── VulnDetailDrawer.tsx       # 漏洞详情抽屉(OSV版本区间+PoC证据链+一键应急)
        ├── SoarCenterView.tsx         # SOAR应急作战室(工单/CMDB/三阶段规则/SSE时间线)
        ├── SoarPlaybookManager.tsx    # 应急流程编排编辑器与人员值班通讯录
        ├── VendorsView.tsx            # Finviz风格厂商风险热力树图+OSV生态
        ├── AlertsView.tsx             # 5通道高危预警订阅管理
        ├── AiStudioView.tsx           # AI规则工坊(批量任务队列+通道配置)
        ├── SyncCenterView.tsx         # 数据源配置与同步维护中心
        ├── AuthModal.tsx              # 账号登录与注册弹窗
        └── SecurityAuditView.tsx      # 账号清单与登录访问安全审计日志
```

---

## 四、快速开始（部署与使用）

### 环境要求
- **Docker & Docker Compose**（用于一键启动PostgreSQL 16 + Redis 7 + TIP后端 + SOAR引擎 + 前端）
- **Python 3.9+、`curl`、`git`**（仅用于首次及后续执行7源数据同步脚本`real_ingest.py`，**仅使用Python标准库，无需安装任何第三方pip包**）
- 能访问GitHub/CISA/FIRST/Google OSV静态下载链路的网络环境

### 1. 一键启动6容器服务
```bash
git clone https://github.com/madman4/vulnlens-tip.git
cd vulnlens-tip
docker compose up -d --build
```

等待容器构建并健康启动（约20~40秒，后端与SOAR服务会自动在PostgreSQL中初始化全部表结构、默认管理员账号、示例企业资产与默认应急编排剧本），访问：
- **Web控制台**：`http://localhost:8080`
- **TIP后端健康检查**：`http://127.0.0.1:3001/api/health`
- **SOAR引擎健康检查**：`http://localhost:8080/soar/health/live`
- **PostgreSQL**：`127.0.0.1:5432`（默认库`vulnhub`，用户/密码`vulnhub`/`vulnhub123`）

### 2. 同步7大官方真实漏洞数据
首次部署完成时漏洞库为空（页面与SOAR功能可正常访问，但CVE数为0）。在项目根目录执行全量同步脚本即可自动拉取并入库全部7个官方源（缓存至本地`data/feeds/`，已加入`.gitignore`）：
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
> 提示：如需强制忽略本地缓存重新下载官方最新压缩包，可追加`--force-download`参数。

### 3. 默认账号与配置建议
- 初始管理员账号：`admin`/`Admin@2026`
- 可在右上角点击**「登录/注册」**直接注册新账号（含图形验证码与审计日志记录）。
- 进入**「应急响应作战室 → 应急流程编排」**，填入您的真实飞书/钉钉/企业微信群Webhook或外部工单API地址，即可在启动应急响应时真实触发分角色派单与群`@`提醒。

---

## 五、环境变量配置（可选）

生产环境部署时可在`docker-compose.yml`同级目录创建`.env`文件配置以下项：

| 变量名 | 说明 | 默认值 |
| :--- | :--- | :--- |
| `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` | PostgreSQL账号、密码与库名 | `vulnhub`/`vulnhub123`/`vulnhub` |
| `WEB_PORT`/`API_PORT`/`PG_PORT` | 前端、后端、数据库宿主机映射端口 | `8080`/`3001`/`5432` |
| `SOAR_IM_DRY_RUN` | 是否启用SOAR IM推送演练模式（生产建议保持`false`真实推送） | `false` |
| `ADMIN_API_TOKEN` | 开启后，修改数据源/预警/AI通道等写接口需携带`Authorization: Bearer <token>` | 未设置（本地内网免密模式） |
| `CORS_ORIGINS` | 允许跨域访问的前端Origin列表（逗号分隔） | `http://localhost:8080,http://127.0.0.1:8080` |

---

## 六、安全设计要点

- **防SQL注入**：全库查询100%采用参数化绑定（Node `pg` `$1, $2...` / Python SQLAlchemy ORM与绑定参数），严禁拼接用户输入。
- **防SSRF攻击**：所有对外请求（AI接口、预警Webhook、自定义数据源、SOAR编排Webhook与HTTP回调）均拦截云元数据地址（`169.254.169.254`等）与非法协议。
- **防密钥外带与泄露**：AI API Key、预警Webhook Secret返回前端前强制掩码脱敏；修改AI Base URL时禁止复用已存密钥发起测试请求。
- **防XSS与点击劫持**：外部链接统一经`safeUrl.ts`校验协议（拦截`javascript:`/`data:`），Nginx启用`X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy`等安全响应头。
- **最小端口暴露**：PostgreSQL、Redis、TIP后端与SOAR引擎默认仅在容器内网或`127.0.0.1`暴露，对外统一由Nginx代理。

---

## 七、功能演进与后续规划(Roadmap)

- [x] **对接应急响应与工单系统(SOAR闭环)**：已内置SOAR应急指挥台、企业CMDB资产碰撞、分角色编排剧本（一线值班/二线安全/产研/业务运维/业务开发）、真实IM群Webhook `@`提醒与外部ITSM/Jira/WAF HTTP回调接口。
- [x] **互联网媒体舆情接入与「漏洞炒作热度排行」**：已接入8大主流安全媒体RSS，结合页面点击量、利用难度与CISA KEV/EPSS构建综合应急热度排行与AI一键研判。
- [x] **应急跑马灯按热度智能驱动**：大盘顶部已升级为「高热应急播报」跑马灯，按综合应急热度动态置顶展示并支持一键发起应急。
- [x] **企业常用应用与组件聚焦（降噪视图）**：已内置99个企业高频核心组件白名单（OS/中间件/数据库/大数据/云原生/开发栈），自动过滤冷门插件噪音。
- [ ] **自动化CMDB/资产扫描器同步**：支持定时同步企业现有CMDB、云平台资产清单或Kubernetes集群镜像SBOM，实现漏洞影响面分钟级自动测绘。
- [ ] **WAF/IDS/SIEM策略一键下发回滚**：支持对接主流商业与开源WAF/SIEM管理面API，实现AI生成规则的灰度下发、命中观测与一键回滚。

---

## 八、数据源开源许可说明与免责声明

### 1. 上游数据源许可与归属声明
本项目本身**不在代码仓库中打包、托管或分发任何上游漏洞数据集或漏洞利用代码（PoC/EXP）**，所有数据均由部署方自行通过官方公开接口同步至本地数据库。各上游数据源的版权与许可归原发布方所有，使用与二次分发请遵守对应协议：

| 数据源 | 发布机构 | 适用协议/条款 | 本项目集成方式与合规说明 |
| :--- | :--- | :--- | :--- |
| **CVEProject/cvelistV5** | CVE Program/MITRE | [CVE Terms of Use](https://www.cve.org/Legal/TermsOfUse) | 公开免费、允许商业与非商业使用，保留标准CVE编号与归属 |
| **CISA KEV** | 美国网络安全和基础设施安全局(CISA) | Public Domain（公共领域） | 无版权限制，直接引用在野利用状态与到期日期 |
| **Google OSV** | Google(`osv.dev`) | **CC-BY-4.0**（数据） | 遵循署名义务，明确标注受影响版本区间来源于Google OSV |
| **FIRST EPSS** | FIRST.org | [EPSS Terms of Use](https://www.first.org/epss/) | 遵循来源署名要求，仅用于风险优先级辅助评估 |
| **Nuclei Templates** | ProjectDiscovery | **MIT License** | 仅索引CVE关联元数据与官方仓库链接，不打包分发模板源码 |
| **Exploit-DB** | OffSec | GPL v2/v3（仓库脚本） | **仅解析`files_exploits.csv`索引映射与外链**，不托管、不分发利用脚本 |
| **PoC-in-GitHub** | `nomi-sec`及各GitHub作者 | 各上游仓库独立协议 | **仅提取CVE-ID与GitHub仓库链接元数据**，不托管任何第三方PoC代码 |

### 2. 合法合规使用与免责条款
1. **仅限防御与授权用途**：本项目定位为**企业防御性漏洞情报管理、资产风险评估、应急响应编排与安全规则生成平台**。平台中索引的外部PoC/EXP链接、无害化检测模板及AI生成的防护/巡检脚本，**仅限用于已获得明确书面授权的自身网络与信息系统安全防御、漏洞修复验证及合规审计**，严禁用于任何未经授权的扫描、渗透测试或恶意攻击行为。任何违反《中华人民共和国网络安全法》《数据安全法》《网络产品安全漏洞管理规定》或当地法律法规的行为，均由使用者自行承担全部法律责任，项目作者不承担任何连带责任。
2. **数据按现状（AS-IS）提供**：所有漏洞情报、评分（CVSS/EPSS）、舆情摘要与版本区间均自动同步自上游公开源，可能存在延迟、上游口径调整或信息不完整的情况，本项目不对数据的绝对准确性、完整性或适用性作任何明示或暗示担保。
3. **AI生成规则与自动化编排的灰度验证要求**：AI规则工坊生成的WAF/Suricata/Nuclei/Sigma/Python脚本及SOAR自动化回调仅作为安全运营辅助手段，**在生产环境上线前务必经过人工复核与灰度测试**，避免因规则误报、误拦截或接口差异影响业务可用性。
4. **品牌与商标独立声明**：本项目部分界面交互灵感参考了业界优秀安全与金融可视化产品（如阿里云AVD、Flashpoint Ignite、Finviz），但与上述任何公司或产品均**无任何隶属、授权或背书关系**。
