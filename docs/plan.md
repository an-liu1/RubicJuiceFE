# Rubicon 代工 & 订单管理系统 — 详细产品计划（v8）

> 状态：**公开静态首页已上线；管理系统待进入阶段 1。**
> v8 变更：腾讯云服务器、前端生产 CI/CD、域名与 HTTPS 已就绪，静态首页已上线至 [rubiconexotic.live](https://rubiconexotic.live/)。后端、业务功能和测试环境仍待实施（见第 14、16 节）。
>
> v7 变更（甲方第一轮书面反馈，见 21.4）：
> - **取消下单客户（buyer）**：只有代工客户；buyer 门户、产品目录、销售发票、Rubicon 自有产品全部移除。
> - **权限改为由 superadmin 按用户配置**：每个模块分无 / 查看 / 编辑，可限定 admin 能看哪些客户（5.3）。superadmin 可以按客户查看全部数据（客户视图，6.11）。
> - **原料分两层扣减**：订单进来时按配方做预估占用（虚拟扣减），生产过账时才按实际领料扣减（6.6.5）。新订单自动检查成品和原料是否足够。
> - 新增：生产计划页（按配方计算）、配方 / 新产品管理、**退货**（退回入库或报废，6.9.6）、**数据中心**（筛选、展示、下载，6.10.1）。
> - **拆单发货时 admin 介入**：计算值（托数、毛重、拆托）可以手工改，所有校验只警告、不阻止（6.9.2）。
> - Excel 疑点已有答复：
>   - 每批损耗统一 400 L。
>   - 产品名以 “100% Mango Juice” 写法为准。
>   - 承运商以 SABRETOOTH / GROUNDLINX / HIGHLIGHT 为准。
>   - 发票不再显示金额英文大写。
>   - PDF 订单行数不固定，按实际行数读取。
> v6 变更：根据 Sunberry 标准下单 PDF 样本重写 6.8.3 PDF 订单导入：优先读取表单字段；给出字段映射表；补全年份规则；按 SKU / UPC 匹配产品；用第 2 页 Pro Forma 交叉核对；同一 PO 再次下发时走修订流程；扫描件改为手工录入。订单新增要求提货日期、终端买家、发货要求等字段；物料新增 clientSku、unitUpc；ShipTo 新增 appointmentUrl。N17–N23 已确认。Organic 200ml 工作簿已确认与 1L 生产工作簿格式、验证完全相同（只是产品不同），直接复用同一套同步映射，不再需要提供该文件。
> v5 变更：按你在第 19 节的全部回答更新。去掉 6 周仓储、品牌官网、Sage 对接；界面只做英文；所有用户强制 MFA；部署改为腾讯云（多伦多）+ MongoDB Atlas；Organic 200ml 纳入每日同步；盘点一律明盘；每批损耗按产品由 admin 填写。第 19 节改为答案汇总，新增第 20 节“待你提供的清单”和第 21 节“第二轮问题 N1–N12（已全部确认）”。不导入历史（期初手工录入）、并行期即用系统开票、长期免费数据库 + 每晚备份、邮件用 SendGrid。
> 配套文档：[excel-logic-spec.md](./excel-logic-spec.md)（两个 Sunberry Excel 的完整解析：每张表的验证、公式、表间关系、VBA 宏）
> 原始解析产物（overview.md、sheets.md、vba/*.bas）未纳入本仓库

---

## 目录

0. 文档说明
1. 背景、目标与范围
2. 术语表
3. 已确认的决定
4. 技术栈与系统架构
5. 角色与权限
6. 功能需求详述（按模块）
7. 数据模型（MongoDB）
8. 编号规则
9. 计算规则汇总（从 Excel 迁移）
10. API 清单
11. 前端路由与页面清单
12. 非功能需求
13. 测试策略
14. 环境、部署与运维
15. 上线策略：并行期 + 每日 Excel 同步
16. 实施阶段与验收标准
17. 风险与应对
18. 需要你提供的数据（导入模板）
19. 已确认的问题（答案汇总）
20. 待你提供的清单（按阶段提醒）
21. **第二轮问题（N1–N23）+ 甲方第一轮反馈（F1–F24）**

---

## 0. 文档说明

- 本计划基于三份输入：
  1. 手写 MVP 草图：首页、登录系统、登录后首页、订单界面（admin 端 / 用户端，进销存）、下单界面（用户端）、盘点（scan 导入、打货、入货，ERP）。
  2. 品牌官网 rubiconexotic.ca（最初作为首页参考；v5 已确认不做品牌官网，只做 Co-Packing 首页）。
  3. 两个 Excel：`SunberryBOL_Jan2024.xlsm`（订单 / BOL / 出货）和 `Sunberry_Production_Records_feb 2025.xlsm`（物料流水 / 生产 / 库存 / 发票）。
  4. Sunberry 标准下单 PDF 样本：`2026-99-12-9506-SB-RUB- McLane Kissimmee PO MZ10099703-01.pdf`（“BOL & Purchase Order – Release Form” + 报关 Pro Forma Invoice）。
- 凡是标注 **【Qxx】** / **（Nxx）** 的地方，答案见第 19 节和第 21 节。PDF 订单导入的问题 N13–N23 都已确认。

---

## 1. 背景、目标与范围

### 1.1 业务背景（从 Excel 推断）

- **Rubicon Food Products**（1-180 Brodie Drive, Richmond Hill, ON）既有自有品牌 **Rubicon Exotic**，也做 **代工（co-packing）**。
- 目前主要代工客户是 **Sunberry Limited, LLC**：生产 SunBerry Farms 1L 果汁，约 24 个成品 SKU（含 FRENCH 版、Tomato、Nectar 系列）。每箱 12 盒，每托 75 箱。
- **流程**：
  1. Sunberry 下单，带 SunBerry No.（如 `12-9506`）和终端客户的 Customer PO（McLane、Michael Lewis、航空配餐等）。
  2. Rubicon 安排生产、预约提货、开 BOL 发货。
- **原料**：大部分由 Sunberry 提供（寄存，即 consignment）；酸、糖、托盘、托盘纸、缠绕膜等由 Rubicon 提供。
- **每周开票**：
  - 代工费 = 生产箱数 × 单价（2.70 CAD；Tomato 3.50）。
  - 原料费 = Rubicon 提供的原料消耗 × 标准价 × 1.10。
  - （Excel 里还有一张隐藏的 6 周仓储计量表，已确认**不纳入**本系统。）
- 历史外部链接中还出现过 KiJu、SunRose、Organic 200ml、Dole 等项目，说明代工客户是**多个、会变化的**。

### 1.2 现状痛点

1. 出货在 BOL 工作簿开单后，还要**人工到生产工作簿再录一遍**（OVERVIEW 的 “In System” 列就是用来追这件事的）。
2. 主数据重复维护：产品和地址在两个工作簿各有一份，承运商没有主数据，有拼写错误。
3. OVERVIEW **写死了 13 个产品列**，新产品不进 TOTAL。
4. 每张 BOL 一个 sheet，已有 200+ 张，依赖 VBA 同步和校验，文件越来越慢。
5. 流水里有手写公式（如 `=3054+75`）、VLOOKUP 范围不一致、`#REF!`、49 个失效的外部链接。
6. 单人单文件，无法多人协作，没有权限控制；客户只能通过邮件拿信息。
7. 关键参数写死在宏里：发票收件人、PDF 路径、Python 路径。

### 1.3 目标

- **G1 单一数据源**：订单 → BOL → 出货 → 库存流水自动串联，一次录入。
- **G2 规则保真**：Excel 中的验证、计算和宏流程在系统里 1:1 实现，见第 9 节。
- **G3 多客户**：支持多个代工客户，数据隔离；superadmin 按用户配置访问权限（F1：没有下单客户）。
- **G4 客户自助**：客户能下单，查看订单、BOL、库存和发票。
- **G5 平滑过渡**：并行期每天自动导入 Excel，对账一致后按模块切换。
- **G6 盘点数字化**：支持扫码枪、手机摄像头、文件导入三种录入。

### 1.4 范围

| 第一期包含 | 第一期不包含（可后续） |
|---|---|
| 公开首页（Co-Packing 介绍 + 联系 + 登录，内容可后台编辑） | Rubicon Exotic 品牌官网、Where to Buy |
| 登录 + 权限 + 全员 MFA | Sage 对接（已确认不对接，数据只在本系统） |
| 主数据（客户、地址、承运商、物料、价格、配方） | 6 周仓储计费（已确认移除） |
| 库存流水（含退货）、生产、订单（含成品 / 原料够不够的检查）、客户下单门户、BOL | 在线支付、应收账款 |
| 生产计划（按配方计算原料需求）、原料预估占用、配方 / 新产品管理 | **下单客户（buyer）门户、产品目录、销售发票、Rubicon 自有产品**（F1 已确认不做） |
| 数据中心（任意筛选、展示、下载）、客户视图（superadmin 按客户查看全部数据） | 发票金额英文大写（F18 已确认不要） |
| 报表、仪表盘、提货 / 生产日历 | 移动 App（第一期用响应式网页） |
| 发票（代工费 + 原料费） | 托盘标签 SSCC、箱唛打印 |
| 配方计算 + 成本测算 + 空白 QC 批次单 | 电子 QC 记录（实测值判定） |
| 盘点（三种录入，明盘） | 多仓库 / 库位管理（目前只有一个仓库，有变化时再加） |
| 每日 Excel 同步（3 个工作簿）+ 对账 | 站内通知（铃铛） |
| 界面英文（保留多语言框架） | 其它界面语言 |

---

## 2. 术语表

| 术语 | 含义 |
|---|---|
| Copack / 代工 | Rubicon 为客户生产其品牌产品 |
| Client | 系统中的客户，都是 copack（代工客户）；第一期没有下单客户（F1） |
| 预估占用（Reserved） | 未发订单在成品不够时，按配方算出的原料 / 包材需求量。只是“虚拟扣减”，不产生流水 |
| 预估可用 | 原料实际库存 − 预估占用 |
| Customer PO | 终端客户的采购单号，是订单和 BOL 的主键（Excel 里 sheet 名为 `BOL_<PO>`） |
| SunBerry No. / clientOrderNo | 品牌方（客户）的订单号 |
| BOL | Bill of Lading，提货单 / 出货单 |
| FG / RM / PKG | 成品 / 原料 / 包材 |
| Sage Code | 物料编码（与 Sage 系统一致），如 `SBNM12X1L`、`CCMA-17` |
| Lot Code | 批号，格式 `MM/YY/RMM-NNN`，如 `12/26/R12-960` |
| FCE / SID | FDA 罐头厂注册号 / 工艺备案号（印在 BOL 上） |
| Movement Type | 流水类型：Open Stock、Receiving、Production、Issue、Shipping、Sample、Adjustment |
| Free Stock / Allocated | 可用库存 / 已被未发订单占用的库存 |
| LPO | 发票号（`RP` + 日期） |
| 并行期 | Excel 继续用、系统每天自动导入 Excel 的过渡阶段 |

---

## 3. 已确认的决定

| # | 主题 | 决定 |
|---|---|---|
| D1 | 前端 | 沿用现有 `RubicJuiceFE`：Vue 3 + Vite + Pinia + Vue Router，**JavaScript**，UI 用 **Element Plus** |
| D2 | 后端 | **NestJS + TypeScript**（新仓库 `RubicJuiceBE`） |
| D3 | 数据库 | **MongoDB**（Atlas 云） |
| D4 | 部署 | 云部署（详见 D17） |
| D5 | 角色 | superadmin、admin 给 Rubicon 员工；client 给客户 |
| D6 | 客户类型 | ~~copack + buyer~~ → **只有代工客户（copack）**（F1） |
| D7 | 多客户 | 支持；客户资料由你按第 18 节模板提供 |
| D8 | 第一期范围 | 包含发票（代工费 + 原料费）、配方计算和成本测算、空白 QC 批次单；**不含 6 周仓储** |
| D9 | 编号 | 系统按现有格式自动生成（BOL 号、批号、发票号） |
| D10 | 负库存 | **只警告，不阻止** |
| D11 | 上线方式 | **并行期 + 每日自动导入 Excel**（Sunberry 1L BOL、1L 生产、Organic 200ml 生产 三个工作簿），稳定后再停用 Excel |
| D12 | 盘点录入 | 扫码枪 + 手机摄像头 + 文件导入，三种都要；**一律明盘** |
| D13 | 公开首页 | 不做品牌官网；只做 Co-Packing 介绍 + 联系表单 + 登录入口，内容存数据库、后台可编辑 |
| D14 | Sage | 不对接、不导出；数据只在本系统内处理 |
| D15 | 语言 | 界面只做英文（保留 i18n 框架）；用户手册提供中英文 |
| D16 | MFA | **所有用户强制**（superadmin / admin / client），用 Microsoft Authenticator（标准 TOTP） |
| D17 | 部署 | 服务器：**腾讯云多伦多，独立服务器**（与公司现有网站服务器无关）；数据库：**MongoDB Atlas 免费集群（长期使用）**，每晚备份到腾讯云 COS |
| D18 | 每批损耗 | 每个产品（配方）单独设置，由 admin 填写；生产计算和原料计划都用这个值 |
| D19 | 主数据 | 先用生产工作簿的写法做测试数据，后期由你提供正式清单更新（见第 20 节）；沿用现有物料编码（原 Sage Code，界面叫 Item Code） |
| D20 | 历史数据 | **不导入历史**（N6）；同步开始日 T0 的期初余额和未完成订单**由 admin 手工录入**（N11），之后只导入新增数据 |
| D21 | 发票 | **并行期就用系统正式开票**（N10）：发票模块一开始就是系统模式，Excel 不再开票 |
| D22 | 备份 | 接受免费集群 + 每晚备份，实际 RPO 24 小时（N1） |
| D23 | 权限 | **superadmin 按用户配置**：每个模块分 无 / 查看 / 编辑；admin 可以限定只看指定客户；client 只能看本客户（F2） |
| D24 | 原料扣减 | **两层**：订单进来时按配方做预估占用（虚拟扣减，不产生流水）；生产过账时按实际领料扣减。报表分开显示（F5） |
| D25 | 新订单检查 | 新建、接单、PDF 导入、修订订单时，检查成品可用量和原料预估可用量，不够时只警告（F6） |
| D26 | 退货 | 按 BOL 登记，admin 选择退回入库或报废（F7） |
| D27 | 拆单 / 手工介入 | 发货时可以拆单，计算值可以手工改（需填原因），校验只警告、不阻止，admin 确认（F8） |

---

## 4. 技术栈与系统架构

### 4.1 技术栈

| 层 | 选型 | 用途 |
|---|---|---|
| 前端框架 | Vue 3.5 + Vite + Pinia + Vue Router（现有项目） | |
| UI | Element Plus + 自定义主题（公开首页 / 后台 / 门户三套配色） | 表格、表单、对话框 |
| 国际化 | vue-i18n | 只启用英文；文案集中管理，方便以后加语言 |
| HTTP | axios（拦截器：带 token、401 自动刷新、统一报错） | |
| 图表 | ECharts（vue-echarts） | 仪表盘、报表 |
| 扫码 | `@zxing/browser` | 手机摄像头扫码（扫码枪按键盘输入处理） |
| Excel | SheetJS（前端预览）+ exceljs（后端读写） | 导入导出 |
| 后端框架 | NestJS 10 + TypeScript | 模块化、DI、Guard、Pipe |
| ODM | `@nestjs/mongoose` | |
| 认证 | passport-jwt + argon2 + **otplib**（TOTP，兼容 Microsoft Authenticator）+ qrcode | Access Token + httpOnly Refresh Cookie；全员 MFA |
| 校验 | class-validator + class-transformer | DTO 校验（对应 Excel 的数据验证） |
| 文档 | `@nestjs/swagger` | OpenAPI |
| 定时任务 | `@nestjs/schedule` | 每日邮件草稿、同步未到提醒、每晚数据库备份 |
| PDF | pdfmake | BOL、发票、配方批次单 |
| 邮件 | nodemailer → **SendGrid**（N12），需要在发信域名 DNS 上做 SendGrid 域名验证（SPF / DKIM） | 发件地址如 `noreply@<域名>` |
| 安全 | helmet、`@nestjs/throttler`、CORS 白名单 | |
| 日志 / 监控 | pino（nestjs-pino）+ Sentry 免费版 | 结构化日志、错误告警 |
| 文件存储 | **腾讯云 COS**（对象存储，多伦多） | 上传的 Excel、生成的 PDF、附件、数据库备份 |
| 测试 | Vitest（FE，已有）+ Jest（BE）+ mongodb-memory-server + Playwright（E2E） | |
| CI/CD | GitHub Actions（前后端分仓） | 前端已自动构建并发布静态文件；PR 检查和后端镜像构建、部署待接入（第 14 节） |

### 4.2 架构图

```mermaid
flowchart LR
  subgraph Browser
    PUB[公开首页 /]
    ADM[内部后台 /admin]
    POR[客户门户 /portal]
  end
  subgraph Office[Rubicon 办公室]
    XL[(3 个 .xlsm\n1L BOL / 1L 生产 / Organic 200ml\nF:\\CommonFiles)]
    AG[同步小工具\nNode + 计划任务]
    GUN[扫码枪 / 手机]
  end
  subgraph Tencent[腾讯云 多伦多]
    NGX[Nginx + 前端静态文件]
    API[NestJS API\nDocker]
    COS[(COS 对象存储\nExcel/PDF/备份)]
  end
  PUB & ADM & POR -->|HTTPS| NGX --> API
  GUN --> ADM
  XL --> AG -->|API Key 上传| API
  API --> DB[(MongoDB Atlas\n加拿大)]
  API --> COS
  API --> MAIL[SendGrid 邮件]
```

### 4.3 后端模块划分（NestJS）

`auth`（含 MFA）、`users`、`permissions`、`clients`、`ship-to`、`carriers`、`items`、`prices`、`recipes`、`planning`（生产计划 + 预估占用 + 订单检查）、`lots`、`inventory`（transactions + balances）、`production`、`orders`、`bols`、`returns`、`reports`、`data-explorer`（数据中心）、`calendar`、`dashboard`、`invoices`、`stock-counts`、`imports`（模板导入 + Excel 每日同步）、`numbering`、`notifications`、`cms`（公开页面内容）、`settings`、`audit`、`files`、`backup`、`health`。

公共层：`ClientScopeInterceptor`（client 用户限本客户；admin 限其客户范围）、`PermissionsGuard`（按模块 + 查看 / 编辑校验）、`AuditInterceptor`、`TransactionService`（Mongo session 封装）、统一异常过滤器、分页 / 排序 / 筛选 DTO。

### 4.4 前端结构（在现有 `src/` 上扩展）

```
src/
  api/            # axios 实例 + 各模块 API
  layouts/        # PublicLayout / AdminLayout / PortalLayout
  router/         # 路由表 + 守卫（roles / permissions / mustChangePassword）
  stores/         # auth、app、dict（主数据缓存）
  views/public/   # 公开首页（Co-Packing、联系）
  views/auth/
  views/admin/    # 后台各模块
  views/portal/   # 客户门户（代工客户）
  components/     # 通用组件：DataTable、ItemSelect、LotSelect、ScanInput、PdfPreview、ImportWizard
  composables/    # useScanner、usePermission、useTable
  i18n/           # en（只启用英文）
  utils/          # 格式化、计算（与后端共用的规则只做展示，最终以后端为准）
```

---

## 5. 角色与权限

### 5.1 角色

| 角色 | 使用者 | 由谁创建 |
|---|---|---|
| superadmin | Rubicon 管理层 / IT | 系统初始化时生成第一个（命令行 seed） |
| admin | Rubicon 员工（生产、仓库、销售、财务） | superadmin |
| client | 代工客户员工 | superadmin / 有“用户管理”权限的 admin；绑定一个客户 |

【F2 已确认，替代 Q-ROLE-1】**superadmin 控制 admin 和客户的访问权限**：
- superadmin 永远拥有全部权限，并可以按客户查看全部数据（6.11 客户视图）。
- admin、client 的权限由 superadmin 按用户配置（见 5.3）。新建用户时套用默认模板，即下表 5.2，再按需调整。

### 5.2 默认权限模板（✔ 编辑 / R 只读 / 本 = 仅本客户 / — 无；superadmin 可以按用户修改 admin 和 client 两列）

| 模块 | superadmin | admin（默认） | client（默认） |
|---|---|---|---|
| 公开首页 | ✔ | ✔ | ✔ |
| 公开首页内容编辑（CMS） | ✔ | ✔ | — |
| 用户管理 | ✔（含 admin 和权限配置） | 仅创建 / 停用 client 用户（不能改权限） | — |
| 系统设置 / 审计日志 | ✔ | R（设置） | — |
| 客户、地址、承运商 | ✔ | ✔ | 本：地址 R（只能选，不能改） |
| 物料 / 价格 | ✔ | ✔ | 本：物料 R，无成本价 |
| 配方 / 生产计划 | ✔ | ✔ | —（可单独开放规格） |
| 库存流水 | ✔ | ✔ | 本 R（不显示 Rubicon 内部备注） |
| 库存余额（含原料预估占用） | ✔ | ✔ | 本 R（成品 + 寄存原料） |
| 生产记录 | ✔ | ✔ | 本 R（日期 / 产品 / 批号 / 箱数） |
| 订单 | ✔ | ✔ | 本：新建 / 查看；接单前可改、可撤销 |
| BOL / 退货 | ✔ | ✔ | 本 R + 下载 PDF |
| 报表 / 数据中心 | ✔ | ✔ | 本：库存、出货、生产汇总 |
| 发票 | ✔ | ✔ | 本 R + 下载 |
| 盘点 | ✔ | ✔ | — |
| Excel 同步 | ✔ | ✔ | — |
| 客户视图 | ✔ | 按客户范围 | — |

### 5.3 访问控制实现

- **权限配置（F2，superadmin 在“用户与权限”页面操作）**：
  - **模块权限**：对每个模块选 无 / 查看 / 编辑（编辑包含查看）。
  - **导出权限**：一个开关，控制能否在报表和数据中心下载数据。
  - **客户范围**（只对 admin）：全部客户，或指定的几个客户。范围外客户的数据在所有页面、报表、导出中都不可见。
  - **client 用户**：固定只能看本客户；superadmin 在门户模块范围内勾选（下单、成品库存、寄存原料、生产记录、BOL、发票、报表、规格）。这替代原来按客户配置的“门户开关”：客户级开关作为该客户新用户的默认值保留。
  - **模板**：内置“admin 默认”“client 默认”两个模板，也可以自建模板（如“仓库”“财务”）。新用户套用模板后，可以逐项调整。
  - 只有 superadmin 能修改权限；有“用户管理”权限的 admin 只能用默认模板创建和停用 client 用户。
  - 权限修改**立即生效**（用户的 `permVersion` 加 1，下一次请求就按新权限校验），并记入审计日志。
- **JWT 载荷**：`sub, role, clientId?, permVersion, tokenVersion`。完整权限放在服务端缓存，每次请求比对 `permVersion`。
- **接口层**：`@RequirePermission('orders', 'edit')` 装饰器 + `PermissionsGuard`；superadmin 直接放行。
- **数据层**：`ClientScopeInterceptor`：
  - client 用户：查询强制带 `clientId = user.clientId`；写入时强制覆盖 `clientId`。
  - admin 用户：如果设置了客户范围，查询强制带 `clientId ∈ clientScope`。
  - 按 ID 读取时校验归属，不在范围内则返回 404，不泄露资源是否存在。
- **字段层**：client 响应使用专门的序列化 DTO，剔除成本价、内部备注、配方、Rubicon 提供的原料价格等。
- **前端**：
  - 路由 `meta: { roles, permission }`，导航守卫拦截并跳到 403 页面。
  - 菜单、按钮（新建 / 编辑 / 导出）按权限显示。
  - `/admin` 和 `/portal` 两套布局、两套配色，Logo 区显示 “Rubicon Internal” 和 “Customer Portal”。
- **账号安全**：
  - 首次登录强制改密码，并**强制绑定 MFA**。
  - 密码：至少 10 位，含字母和数字，不过期，不能与最近 3 次相同；连续失败 5 次锁定 15 分钟。
  - 改密码、被停用、重置 MFA 后使所有 token 失效（`tokenVersion` 加 1）。
- **MFA（所有用户强制，D16）**：
  - 采用标准 TOTP（RFC 6238，6 位、30 秒），用户用 **Microsoft Authenticator** 扫描二维码绑定（Google Authenticator 等也能用）。不需要 Azure AD / Entra。
  - 绑定时生成 10 个一次性**恢复码**，让用户下载保存。
  - 登录流程：邮箱 + 密码 → 输入 6 位动态码（或恢复码）→ 进入系统。
  - 支持“信任此设备 30 天”（N5 已确认），所有角色适用，可在设置中关闭；改密码或重置 MFA 后信任设备全部失效。
  - 手机丢失：admin 可以重置 client 的 MFA；superadmin 可以重置 admin 的 MFA；superadmin 之间互相重置（因此至少要有 2 个 superadmin）。所有重置记审计日志。
  - TOTP 密钥加密存储（AES-256-GCM，密钥放环境变量）。

---

## 6. 功能需求详述

> 每个模块按：页面 → 字段 → 校验 → 计算 / 规则 → 状态 → 权限 的顺序描述。字段的“来源”列标注其在 Excel 中的位置，便于核对。

### 6.1 公开首页（Co-Packing 介绍 + 登录入口，内容可编辑）

> 已确认（Q-WEB-1/2/3）：不做 Rubicon Exotic 品牌官网，不做 Where to Buy；只做代工服务介绍、联系表单和登录入口，内容存数据库、admin 在后台编辑。

- **当前进度**：静态首页 `/` 已上线；`/login` 仍是占位页。CMS、联系表单、隐私政策及 Cookie 提示仍待实现。
- **页面**：首页 `/`（代工服务介绍）、联系 `/contact`、隐私政策 `/privacy`、登录 `/login`。
- **首页区块**（每个区块都可在后台编辑、排序、显示 / 隐藏）：
  - 顶部导航：Logo、联系我们、**Login** 按钮。
  - Hero：标题、副标题、背景图、按钮（Contact Us / Login）。
  - 服务能力：产能、包装规格（1L Tetra / 200ml）、产品类型（100% Juice、Nectar、Cocktail…）。
  - 质量与认证：FDA 注册（FCE）、QA 流程、认证 Logo。
  - 合作流程：询价 → 配方开发 → 试产 → 量产 → 发货（步骤卡片）。
  - 客户门户介绍：客户登录后能做什么（下单、查库存、查 BOL、查发票）。
  - 联系区块 + 页脚：地址（1-180 Brodie Drive, Richmond Hill）、电话、邮箱、隐私政策链接。
- **CMS（后台“Website Content”页面）**：
  - 区块类型：hero、text+image、feature list、steps、logo wall、contact info。
  - 字段：标题、正文（富文本）、图片（上传到 COS）、按钮文字和链接、排序、是否显示。
  - 草稿 / 发布两种状态，发布前可预览；记录修改历史，可回滚到上一版本。
  - 只有 superadmin / admin 能编辑。
- **联系表单**：姓名、公司、邮箱、电话、留言、意向（Co-packing / Purchase / Other）。提交后存库并邮件通知 admin；反垃圾措施（honeypot + 限流）。后台“Messages”页面查看和标记处理状态。
- **隐私**：基础版隐私政策页面 + Cookie 提示（加拿大 PIPEDA，只用必要 Cookie）。
- **SEO**：meta、Open Graph、sitemap、robots。
- 素材（Logo、图片、品牌色、文案）由你提供，没有的先用占位图（Q-WEB-4）。

### 6.2 认证

| 功能 | 规则 |
|---|---|
| 登录 | 邮箱 + 密码 → **MFA 动态码** → 返回 access token（15 分钟），refresh token 放 httpOnly + Secure + SameSite cookie |
| 首次登录 | 强制改密码 → 强制绑定 MFA（显示二维码，输入一次动态码确认）→ 下载恢复码 |
| 登录后跳转 | superadmin / admin → `/admin`；client → `/portal` |
| 忘记密码 | 输入邮箱 → 发送一次性链接（30 分钟有效，单次使用）；无论邮箱是否存在都返回相同提示；重置后仍需 MFA |
| 重置 / 修改密码 | 至少 10 位，含字母和数字；不能与最近 3 次相同；不过期 |
| 管理员重置 | 重置密码（发重置邮件）和 / 或重置 MFA（下次登录重新绑定） |
| 登出 | 清除 cookie，撤销 refresh token |
| 会话 | 空闲 8 小时超时，最长 7 天必须重新登录 |

### 6.3 用户管理

- **列表**：邮箱、姓名、角色、所属客户、权限模板、客户范围、状态、最后登录时间；按角色、客户、状态筛选。
- **新建**：
  - superadmin 可以建 admin 和 client；有“用户管理”权限的 admin 只能建 client。
  - client 必须选择客户。
  - 选择权限模板（默认按角色）；superadmin 可以继续逐项调整（见 5.3）。
  - 创建后发欢迎邮件（含设置密码链接）。
- **权限页**（superadmin）：模块 × 无 / 查看 / 编辑 的勾选表、导出开关、客户范围（admin）；模板管理；“按模板批量应用”。
- **编辑 / 停用**：停用后立即失效。不允许删除，只能停用，以保留审计记录。
- **重置**：重置密码、重置 MFA（见 5.3 的权限规则）。
- **校验**：邮箱唯一（不区分大小写）；不能停用最后一个 superadmin；不能修改自己的角色；系统提示保持至少 2 个 superadmin。
- 一个客户可以有多个账号，第一期都由 admin 创建，不设客户主账号（Q-ROLE-6）。

### 6.4 主数据

#### 6.4.1 客户 Clients

| 字段 | 说明 | 校验 |
|---|---|---|
| code | 简码，用于编号，如 `SB` | 必填、唯一、2–6 位大写字母或数字 |
| name | 全称 | 必填 |
| clientType | 固定为 `copack`（F1：没有下单客户）；字段保留，便于以后扩展 | — |
| billingAddress、contacts[] | 账单地址、联系人 | |
| currency | CAD / USD | 必填 |
| copackFee | 默认代工费 / 箱（如 2.70） | copack 必填，≥ 0 |
| copackFeeOverrides[] | 按产品覆盖（Tomato 3.50），带生效日期 | |
| rmMarkupPct | 原料加价 %（10） | 0–100 |
| invoiceTerms | 开票日 = 期末 +3 天，到期 = 开票日 +30 天 | 整数 |
| taxConfig | 税号、税率（GST/HST）；默认 CAD、不收税，按客户配置 | |
| invoiceEmails、dailyEmails | to[] / cc[] | 邮箱格式 |
| numbering | bolPrefix（`RUB-SB`）、lpoPrefix（`RP`） | |
| portalSettings | 该客户新用户的默认门户可见项：寄存原料余额、生产记录、配方规格（具体到每个用户由 superadmin 调整，见 5.3） | |
| status | active / inactive | |

#### 6.4.2 收货地址 ShipTo（来源：`Sunberry_Validation` A–D、`Customer List`）

- 字段：
  - clientId、locationNo（原编号 “1.”、“2.”…）、name（如 “MCLANE NEW JERSEY”）
  - fullAddress（多行）、city、state / province、postalCode、country
  - shortLocation（如 “Carneys Point, NJ”，在 OVERVIEW 的 Location 列使用）
  - contact、receivingHours、appointmentUrl（预约网址，如 Capstone 的 managedreceiving 网站）、notes（如“须提前 72 小时预约”）、active
- 校验：同一客户内 name 唯一；必填 fullAddress、shortLocation。
- 导入时会把 Excel 里的 `_x000D_` 换行和多余空格清洗掉（对应 `CLEAN()`）。
- 已确认（Q-ROLE-2）：收货地址只能由 admin 维护，客户下单时只能选择；需要新地址时联系 admin 添加。PDF 导入时 admin 可以直接用 PDF 里的地址新建（N23）。

#### 6.4.3 承运商 Carriers

- 字段：name、aliases[]、contact、active。正式名称已确认（F14）：**SABRETOOTH**（别名 SABREETOOTH）、**GROUNDLINX**（别名 GROUNDLIX）、**HIGHLIGHT**（别名 highlight）。
- 导入历史数据时按别名归一化。BOL 里用下拉框选择，并允许“新增承运商”。

#### 6.4.4 物料 Items（来源：`Master_Material_List`、`Sunberry_Validation` E–F、`FCE SID`、`Pallet Qty_RM` 校验表）

| 字段 | 说明 |
|---|---|
| clientId | 物料所属客户；Rubicon 共用物料为 null |
| sageCode（界面显示为 Item Code） | 唯一，如 `SBNM12X1L`、`CCMA-17`、`PMPA-SBNM`；不对接 Sage，只沿用现有编码作为物料编号 |
| name | 如 “SunBerry Farms Mango 100% Juice” |
| aliases[] | 历史名称变体。正式名称统一用 “100% Mango Juice” 写法（如 “Sunberry Farms 100% Mango Juice”，F13）；另一种写法 “SunBerry Farms Mango 100% Juice” 作为别名 |
| type | FG / RM / PKG |
| category | FinishedGoods、Pulp、Flavor、DryIngredient、Laminate、Packaging、Water（来自 `Data_Sheet` D 列） |
| suppliedBy | client / rubicon（决定是否算原料费、是否计入客户寄存余额） |
| baseUnit | Case / Kg / Piece |
| packUnit、packSizeKg | Drum / Pail 及每桶 kg（如 275、215、228、20），录入时按 packQty × packSizeKg 换算 |
| unitsPerPallet | 每托单位数（原料托盘数用） |
| rollSize | 纸盒每卷张数（7000）；Helicap 每托 105000 |
| fg.* | size（1L / 200ml）、unitsPerCase（12）、casesPerPallet（75）、caseWeightLb（28.33）、gtin14、**unitUpc**（单瓶 UPC，如 `856128004075`）、**clientSku**（客户 SKU，如 Sunberry `000410317`，PDF 导入匹配用）、fce、sid、shortName（OVERVIEW 列名，如 “Mango”、“DF”）、language（EN / FR）、bolSortOrder |
| active | |

- **校验**：
  - sageCode 唯一。
  - FG 必须填 casesPerPallet 和 unitsPerCase。
  - packUnit 为 Drum 或 Pail 时，packSizeKg 必填。
  - gtin14 做 14 位校验位验证。
- 【Q-DATA-1/2/3 + F10/F17】部分 GTIN 有重复或疑似错误（Pineapple 和 Cranberry 都是 `10856128004034`），产品名两个工作簿写法不同。**客户会提供所有产品的固定清单（含 GTIN）和物料编码清单**（L4、L21）；在那之前用生产工作簿的写法和 Excel 默认规格（12 盒/箱、75 箱/托、28.33 lb/箱）做测试数据，疑似错误的条目在导入时标记。产品和地址主数据**全系统只维护一份**（F19）。
- 仓库：目前只有一个（Richmond Hill）。数据模型预留 `warehouseId`，以后有外租仓库时再启用（Q-DATA-5，见第 20 节提醒）。

#### 6.4.5 价格 Prices

- 类型：
  - `copack`：代工费覆盖。
  - `rm_standard`：Rubicon 提供原料的标准价，按季度生效，如 “Q4 2026”。
  - （~~`sale`：buyer 销售价~~，F1 已移除。）
- 字段：clientId?、itemId、priceType、price、currency、effectiveFrom、effectiveTo?、label。
- 规则：按单据日期取当时生效的价格；同一物料、同一类型、同一生效日只能有一条。

#### 6.4.6 配方 Recipes（来源：`Master_Recipe_List` + 16 张配方页，如 Mango、Guava…）

- **表头**：fgItemId、version、status（draft / active / archived）、batchSizeKg（如 10045）、**lossLitersPerBatch（每批固定损耗。F11 已确认所有产品统一默认 400 L，包括原来写 500 的 Grape / MNectar 和写 “+300” 的 Dragonfruit；admin 仍可按产品修改）**、density（公式计算）、expectedCasesPerBatch = (每批升数 − lossLitersPerBatch) / 12、specs（Brix、酸度范围，维 C，pH，风味说明，均质压力）、generatedBy、approvedBy、revisionDate、revisionNo。
- **组成 components[]**：
  - itemId、role（ingredient / paper / cap / strip / tray / pallet / wrap / water）
  - percent（配比 %）或 kgPerBatch
  - 原料 Brix、酸度、是否计入果汁含量、果汁类型（用于计算果汁含量）
  - 单价（成本测算用）
- **计算**（见 9.3）：
  - 水% = 100 − Σ 其它%；每批 kg；每箱克数；桶数。
  - Brix、酸度、果汁含量、密度、升数、预期箱数。
  - 成本 / 箱、成本 / 盒、30% 毛利、40% 零售、USD 价格。
- **QC 批次单**：按配方生成可打印 PDF（含 Lot #、Batch #、开始 / 结束时间、签字栏），对应 Excel 配方页的打印格式。
- **版本**：生产单引用具体的配方版本；修改已有生产单引用的配方时自动生成新版本。
- **配方管理页面（F3：以后会增加新产品）**：
  - **新产品向导**：第一步建成品物料（名称、编码、规格、每箱盒数、每托箱数、每箱重量、GTIN、FCE / SID）；第二步建配方。
  - **复制配方**：以已有配方为起点建新产品或新版本。
  - **编辑时实时计算**：改配比、批量或原料后，立即显示 Brix、酸度、果汁含量、密度、升数、每批预期箱数、成本 / 箱；超出规格范围时标红。
  - 草稿 → 生效（同一产品同时只有一个生效版本）→ 归档；保留版本历史，可以对比两个版本的差异。
  - 生效的配方自动用于：生产单计算（6.6.1）、生产计划和原料预估占用（6.6.5）、新订单检查（6.7.3）。
- **权限**：只有 admin 可见；客户门户默认不显示配方和规格（可按客户打开“显示规格”开关）。
- **成本常量**（Q-PRD-5）：代工费 2.46、运费 1400/18/75、USD/CAD 汇率 1.32、包材单价等，在系统设置中维护，汇率手动更新。

### 6.5 库存流水与余额（替代 `MatRec`）

#### 6.5.1 流水类型与符号（来源：`Data_Sheet` A–B）

| movementType | 中文 | 符号 | 录入入口 |
|---|---|---|---|
| OPEN_STOCK | 期初 | + | 期初导入 / 表单 |
| RECEIVING | 收货 | + | 收货表单（扫码） |
| PRODUCTION | 生产入库 | + | 生产单过账自动生成 |
| ISSUE | 生产领料 | − | 生产单过账自动生成 |
| SHIPPING | 出货 | − | BOL 发货过账自动生成 |
| SAMPLE | 样品 | − | 样品表单 |
| ADJUSTMENT | 调整 | 按输入正负 | 调整表单 / 盘点审批 |
| RETURN | 退货入库 | + | 退货登记（6.9.6，F7） |
| SCRAP | 报废 | − | 退货选“报废”时自动生成；也可以手工报废（必须填原因） |

#### 6.5.2 规则

- **流水不可修改、不可删除**。更正方式是“冲销”：生成一条反向记录（`reversalOf`）后，再录一条正确的记录。
- **每条流水在同一个 Mongo 事务里同时更新余额**（`inventoryBalances`，按 clientId + itemId + lotCode 汇总）。
- 流水里保存物料快照（编码、名称、类别、单位、供应方），以后主数据改名不会影响历史记录。
- 桶 / 罐录入：用户输入桶数 → `qty = packQty × packSizeKg`（kg）。
- **负库存只警告**：预检查发现余额会变成负数时，返回 `warnings[]`，前端弹窗让用户确认后再提交（`confirmWarnings=true`）；报表中负数标红。
- 单据日期允许早于今天（补录），不允许未来日期；提供**月结锁账**功能（默认关闭，开启后锁定月份不能再录入或冲销）。
- 并行期内，流水模块对来自 Excel 的数据只读（见第 15 节）。

#### 6.5.3 表单（替代 VBA：Receiving / Shipping / Adjustment / OpenStock / Sample）

- **公共字段**：日期（默认今天）、类别（筛选物料）、物料（必选，可搜索名称或编码，也可扫码）、数量、单位提示、批号、Customer PO（出货时用）、备注。
- **单位提示规则**（同 VBA）：
  - Finished Goods → Cases。
  - Laminate / Packaging → Pcs。
  - Dry Ingredient → Kg。
  - 其它 → Kg，并自动带出桶 / 罐规格。
- **校验**：数量必须是数字且大于 0（调整可以为负）；物料必须存在且为 active；提交前显示确认对话框（对应 VBA 的 “Is the information entered correct?”）。
- **收货扩展**：供应方送货单号（可选）、附件上传（COA 等，可选）。
- **样品**：记录接收方，不收费。
- **调整**：admin 手工调整直接过账，**必须填写原因**；盘点产生的调整走审批（见 6.14）。
- **负库存警告**：操作人确认即可，当天的负库存汇总显示在仪表盘。

#### 6.5.4 查询页面

- **流水查询**：按日期、类型、类别、物料、批号、PO、来源（system / excel）筛选；按类型着色（同 Excel 的条件格式）；导出 Excel。
- **余额查询**：按客户、类别、物料、批号汇总；显示单位换算（卷 / 托 / 桶）；负数标红；可下钻到流水明细。
- **原料管理页面（F4）**：原料和包材一页看全：
  - 三列数量：**实际库存**（流水汇总）、**预估占用**（6.6.5）、**预估可用** = 实际 − 预估占用。预估可用小于 0 的标红，表示缺口。
  - 可以展开查看该物料的收货记录、领料记录（按生产单），以及占用它的订单。
  - 页面上直接点“收货”录入进货（扫码可用）。

### 6.6 生产（替代 `SunberryProduction` + `FP` 表单）

#### 6.6.1 生产单向导

1. **基本信息**：生产日期、客户、成品（只列出有 active 配方的成品）、批号（系统生成，可改，见第 8 节）。
2. **输入产量**：生产箱数。系统立即计算：
   - 批次数 = `MROUND(箱数 / 每批预期箱数, 0.5)`。
   - 理论果汁量 = 每批升数 × 批次数；实际用量 = 箱数 × 12 L。
   - 损耗 / 增益（L）及百分比；自动生成备注 “Juice Mix: X Lts. Loss: Y Lts. Z%.”。
   - 每种原料的建议用量 = 配方每批 kg × 批次数；大于 150 时取整到 1，否则取整到 0.1。
3. **包材**：
   - 纸盒用量（输入），损耗 = 纸盒 − 箱数×12，并显示百分比。
   - 瓶盖（Helicap）用量 = 纸盒数（自动带出，可改）。
   - 吸管条（LS-strip，kg）= 纸盒数 × 146 / 1,000,000。
   - 托盘纸：选类型（Brown SunBerry Tray 1L / White Plain Tray…）+ 数量。
   - 托盘：选类型（Pallet HT / Rubicon / HT 4W）+ 数量。
   - 缠绕膜 = `(48+40) × 2 × 2.54 / 1000 × 25 × 托盘数`。
4. **原料实际用量**：建议值可以修改；如需增加配方以外的物料，需要填写原因。
5. **预览 + 过账**：
   - 显示将要生成的全部流水（1 条 PRODUCTION + N 条 ISSUE）。
   - 负库存时显示警告。
   - 确认后在同一个事务里写入。

#### 6.6.2 状态与更正

- 状态：draft → posted → voided。
- 作废时生成全部冲销流水；**已开代工费发票的生产单锁定**，需要先作废发票才能作废生产单。

#### 6.6.3 校验

- 箱数大于 0。
- 同一成品、同一日期重复录入时提示（不阻止）。
- 批号格式校验。
- 纸盒损耗率或果汁损耗率超过阈值时提示，阈值 5%（来自 Material_Records 的 `Loss rate: 0.05`，可在设置中修改）。
- 同一产品一天可以有多个生产单；班次、产线为可选字段（Q-PRD-1）。
- 由 admin 次日录入前一天的生产，支持补录（Q-PRD-2）。
- 支持上传 “Production transfer sheet” 扫描件作为附件（Q-PRD-7）。
- 第一期只打印空白 QC 批次单，不做电子 QC 记录（Q-PRD-6）。

#### 6.6.4 页面

- 生产列表：日期、产品、批号、箱数、批次、损耗率、状态。
- 生产详情。
- 生产汇总：替代 `Production_Summary`，按日期、产品、批号汇总，并生成文本 “Lot Code #… (产品) N cs [日期]”，用于每日邮件。

#### 6.6.5 生产计划与原料预估占用（F3、F5、F6）

**两层扣减**（F5：订单来时虚拟减，生产完成后真实减，要区分）：

| 层 | 什么时候变 | 怎么算 | 是否产生流水 |
|---|---|---|---|
| **实际库存** | 收货、生产领料（ISSUE）、出货、退货、调整 | 流水汇总（同 Excel） | 是 |
| **预估占用**（虚拟扣减） | 订单新建 / 接单 / 修改 / 取消 / 发货，生产过账，配方变更，都会实时重算 | 见下方公式 | **否** |
| **预估可用** | 随上两者变化 | 实际库存 − 预估占用 | 否 |

**预估占用的计算**（每个客户分别计算，因为原料按客户寄存）：
1. 每个成品：需生产箱数 = `max(未发订单剩余箱数合计 − 成品实际库存, 0)`。这就是 Excel 里的 Need To Produce。
2. 按该成品**生效配方**换算：
   - 批次 = `CEILING(需生产箱数 / 每批预期箱数, 0.5)`。
   - 原料 kg = 批次 × 每批 kg。
   - 纸盒 = 箱数 × 12；瓶盖 = 纸盒；吸管条 kg = 纸盒 × 146 / 1,000,000。
   - 托盘纸 / 托盘 = `ROUNDUP(箱数 / 75)`；缠绕膜按 9.2 的公式。
3. 每个物料的预估占用 = 所有成品的需求之和。
4. **生产过账后**：成品实际库存增加 → 需生产箱数减少 → 预估占用自动减少；同时原料按实际领料真实扣减。所以同一批原料不会被扣两次。
5. 没有生效配方的成品不计算原料占用，在页面上提示“缺少配方”。

**生产计划页面**（F3：配方用来做计划和计算，替代 `Raw Mat Request`）：
- 输入：选产品 + 计划箱数（可以多行），或者点“按未发订单带出”，自动填入各成品的需生产箱数。
- 输出（每个产品和合计）：
  - 批次。
  - 每种原料 / 包材的需求量、实际库存、其它订单的预估占用、预估可用、**缺口**。
  - 缺口换算成桶 / 卷 / 托。
- 可以导出 Excel / PDF；可以把一行计划一键生成生产单草稿。
- 计划只是试算，不保存为占用。保存的只有订单产生的占用。

**新订单检查**（F6：新订单要检查库存和原料是否足够）：
- **触发**：客户下单、admin 新建、PDF 导入、修订订单、接单时。
- **成品检查**：订单每行 vs 成品可用量（实际库存 − 其它未发订单的占用）。结果为“足够”，或“需生产 N 箱”。
- **原料检查**：需要生产的部分，按配方算原料 / 包材需求，与预估可用（扣除其它订单的占用）比较。结果为“足够”，或“缺 X kg / 桶”。
- **显示**：订单页面上按行显示绿 / 黄 / 红；接单时汇总提示。**只警告，不阻止**，admin 确认后可以接单。
- 客户门户：客户下单时看到成品可用量（已有，Q-ROLE-4）；原料检查结果默认只给 admin 看，superadmin 可以为客户开放。

### 6.7 订单（替代 OVERVIEW + Open_Orders）

#### 6.7.1 订单字段

| 字段 | 来源（OVERVIEW） | 规则 |
|---|---|---|
| orderNo | — | 系统内部号 |
| clientId | — | |
| customerPO | A Customer PO# | **必填；同一客户内唯一**；不再限制字符和长度（Excel 的限制只是 sheet 名的限制，Q-ORD-6） |
| clientOrderNo | B Suberry No. | copack 必填，不校验格式（Q-ORD-1）；对应 PDF 的 Release No.，修订时旧值记入 releaseHistory |
| customerPODate / releaseDate | — | 可选；PDF 导入时填写 |
| endCustomer | — | 可选；终端买家快照（名称、LocationID、地址、联系人），PDF 导入时填写 |
| createdAt | C Date Created | 自动 |
| shipToId | I Location | 必选 |
| mustDeliverBy | J Must Deliver By | 必填日期 |
| requestedPickupDate | — | 可选；客户要求的提货日期（PDF 中的 cargo ready / PickupDate），只用于参考和看板显示 |
| confirmedPickupDate / Time | E、F Confirmed Date / Time | admin 填写，确认提货预约；支持日期 + 时间段文本（如 “8am to 3pm”） |
| carrierId | K Transporter | admin 填写；PDF 导入时自动匹配 |
| carrierContact | — | 可选；承运商联系人和邮箱 |
| shippingInstructions | — | 可选；发货要求（FIFO、不可双层堆放、预约要求等），带到 BOL 打印 |
| lines[] | L–X 各产品箱数 | **按产品动态行**，不再写死 13 列；每行 itemId + cases |
| totalCases | Y TOTAL | 自动求和 |
| status | G Completed? | 见状态机 |
| shippedAt | D Date Shipped | BOL 发货时自动写入 |
| bolIds | AA BOL No. | |
| remarks | H Remarks | |
| source | — | portal / admin / excel / pdf |

#### 6.7.2 状态机

```mermaid
stateDiagram-v2
  [*] --> submitted: 客户门户下单
  [*] --> open: admin 代下单 / Excel 导入
  submitted --> open: admin 接单
  submitted --> rejected: admin 拒绝
  open --> confirmed: 确认提货日期和承运商
  confirmed --> partially_shipped: 部分 BOL 发货
  open --> partially_shipped
  partially_shipped --> shipped: 全部发完 / 按实发关闭
  confirmed --> shipped: BOL 发货过账
  open --> cancelled
  confirmed --> cancelled
  submitted --> cancelled: 客户撤销
```

已确认（Q-ORD-2）：客户下单需要 Rubicon 审核（submitted → open 或 rejected）。

#### 6.7.3 规则

- **重复检测**：同一客户的 customerPO 重复时报 409（对应 Excel 的重复值高亮和 VBA 的 “BOL already exists”）。
- **部分发货 / 拆单**（Q-ORD-4 + F8）：一张订单可以拆成多张 BOL；全部发完后变为 shipped，期间显示 “partially shipped”。admin 可以“按实发关闭”（短发关闭，必须填原因），剩余箱数不再计入占用。
- **库存和原料检查**（F6）：见 6.6.5“新订单检查”，结果显示在订单详情和列表（绿 / 黄 / 红图标）。
- **修改限制**（Q-ORD-3）：接单前客户可以修改或撤销；接单后客户需联系 admin；admin 可以改，但要留痕。
- **整托**（Q-ORD-9）：没有起订量；非整托只提示，不限制。
- 订单行不绑定批号，批号在 BOL 上指定。

#### 6.7.4 页面

- **订单列表（admin）**：
  - 列与 OVERVIEW 一致：PO、SunBerry No.、创建日期、发货日期、确认日期 / 时间、状态、Location、Must Deliver By、承运商、各产品箱数（动态列）、TOTAL、BOL No.。
  - 筛选：客户、状态、日期范围、地址、承运商。
  - 状态颜色：CANCELLED / YES / 其它，与 Excel 一致。
  - 导出 Excel。
- **Open Orders 看板**（替代 `Open_Orders` + `Inventory Balance` 的分配部分）：
  - 截止日期默认 **今天 + 2 个自然日**（可调，Q-ORD-8）。
  - 按产品显示：库存、全部未发订单量、截止日前需求、今天到截止日之间的需求、可用库存、需生产量。
  - 确认提货日期早于等于截止日的订单行标绿；需求大于库存时标红。
- **订单详情**：基本信息、订单行（含成品 / 原料检查结果）、时间线（谁在什么时候改了什么）、关联 BOL、实际发货的批号明细、退货记录。
- **提货 / 生产日历**（替代 `ExportCalendarJson` 宏，Q-INT-3）：月 / 周视图显示已确认的提货预约（PO、地址、承运商、箱数）和生产单（产品、批号、箱数），点击跳到详情。

### 6.8 下单（客户门户）

> F1：只有代工客户，没有下单客户（buyer）。原 6.8.2 “buyer 客户下单”（产品目录、购物车、销售价、销售发票）已整体移除。

#### 6.8.1 代工客户下单

- 填写：Customer PO、SunBerry No.（客户订单号）、收货地址（从客户的地址列表选）、Must Deliver By、备注。
- 订单行：选产品（只显示该客户的 active 成品）+ 箱数。
  - 旁边显示当前 Free Stock（Q-ROLE-4 已确认显示）。
  - 按 75 箱 / 托提示：显示托数，非整托时提醒。
  - 汇总：总箱数、总托数、估算毛重。
- 提交后：状态为 submitted，邮件通知 admin。
- 客户可以修改或撤销尚未接单（submitted）的订单。
- **批量下单**（Q-ORD-7 已确认需要）：下载模板 → 上传 Excel（一个 PO 一行，列为产品）→ 逐行校验 → 预览 → 批量提交。

#### 6.8.3 PDF 订单导入（客户邮件发 PDF，admin 上传生成订单）

> 场景：客户不登录系统下单，而是把**标准格式的 PDF 采购单**用邮件发给 Rubicon。admin 上传 PDF，系统自动识别并生成订单草稿，admin 核对后提交。

**流程**

```mermaid
flowchart LR
  A[admin 上传 PDF\n可一次多个] --> B{有表单字段?}
  B -- 有（标准 Release Form） --> C[直接读取字段值\n准确率最高]
  B -- 没有，但有文字层 --> C2[按标签 / 正则抽取]
  B -- 扫描件 --> M[仅预览 + admin 手工录入]
  C --> D[自动匹配\n客户 / 收货地址 / 产品 / 承运商]
  C2 --> D
  D --> R{该 Customer PO 已存在?}
  R -- 否 --> E[新订单草稿]
  R -- 是，未发货 --> U[修订草稿\n显示与现有订单的差异]
  R -- 是，已发货 --> X[阻止提交]
  E --> F[admin 左右对照核对 → 提交\n订单 open，PDF 作为附件保存]
  U --> F2[admin 确认“更新现有订单”\n写入订单历史]
  M --> F
```

**1. 上传**
- **上传**：入口在后台“订单 → Import PDF”。支持拖拽，一次可以传多个 PDF。**一个 PDF 只包含一个 PO**（N14），每个 PDF 生成一张草稿。
- 可以先选客户，也可以留空让系统识别：所有客户用**同一个标准格式**（N14），系统按模板的识别规则判断客户（样本中靠标题 “Sunberry Farms”、第 2 页 Sold To “SUNBERRY LIMITED LLC”、回传邮箱域名 `sunberrylimited.com` 识别为 Sunberry）。
- 文件存到 COS，限制 ≤ 10 MB、只接受 PDF。
- **以 PDF 里的字段为准，不看文件名**：样本文件名中的 PO 是 `MZ10099703-01`，表单中的 CustomerPONo 是 `ME10150724-01`，两者不一致。系统使用表单的值；如果文件名里有另一个 PO 格式的字符串，就显示黄色提示，请 admin 确认。

**2. 标准格式：Sunberry “Bill of Lading & Purchase Order – Release Form”**

样本是带**可填写表单字段（AcroForm）**的电脑生成 PDF，共 2 页：
- 第 1 页：Release Form，是下单信息的来源。
- 第 2 页：Universal Logistics 报关用的 Pro Forma Invoice（PAPS），只用来交叉核对（N21）。

**3. 解析（按以下顺序尝试，后端用 `pdfjs-dist` 一个库完成）**

1. **读取表单字段**（首选）：用 `getFieldObjects()` 直接读出每个字段的值。不依赖坐标和版式，准确率接近 100%，免费。
2. **读取文字层**（兜底）：客户“打印成 PDF”或“压平”之后表单字段会消失，这时改用文字层，按模板里每个字段的**标签 / 正则**规则抽取（例如找到 “Release No.” 后面的文字）。全部字段显示为黄色，需要 admin 逐项确认。
3. **扫描件**（既没有字段也没有文字层）：**第一期不做 OCR**（N22）。系统生成一张空白草稿，左边显示 PDF 预览，admin 对照着手工录入，录入后照常提交。导入记录标记为“扫描件 / 手工录入”。以后扫描件多了，再评估接 OCR。

解析在后端完成，几秒内返回；某个字段解析失败时不中断，生成部分填好的草稿。

**4. 字段映射（全局模板，样本中的实际值）**

| PDF 字段 | 样本值 | 订单字段 | 规则 |
|---|---|---|---|
| `ReleaseNo` | 12-9506 | clientOrderNo（SunBerry No.） | 必填 |
| `CustomerPONo` | ME10150724-01 | customerPO | 必填；去掉首尾空格、转成大写；用于判断订单是否已存在（第 6 步） |
| `CustomerPODate` | 12/14 | customerPODate | |
| `ReleaseDate` | 12/17 | releaseDate | 作为补全年份的基准日期 |
| `PickupDate`（cargo ready） | 12/30 | **requestedPickupDate**（要求提货日期） | **不填入确认提货日期**（N19）；确认提货日期和时间仍由 admin 填写 |
| `DeliverBy` | 1/4 | mustDeliverBy | 必填 |
| Buyer 区块 | MCLANE COMPANY, INC.、LocationID 0083967002508、P.O. BOX 6131 TEMPLE TX、BRANDY SWANN | **endCustomer** 快照（终端买家：名称、LocationID、地址、联系人、邮箱） | 只保存和显示，不对应系统里的客户 |
| Deliver To 区块 | MCLANE SUNEAST, 1818 POINCIANA BLVD, KISSIMMEE FL 34758 | shipToId | 见第 5 步的地址匹配 |
| 预约网址 / 预约说明 | managedreceiving.capstonelogistics.com、至少提前 72 小时预约 | shippingInstructions；新建地址时也写入 shipTo.appointmentUrl | |
| `CarrierName`、`CarrierContact1/2` | FUZE、Connor McCarthy、connor.mccarthy@coyote.com | carrierId + carrierContact{name, email} | 承运商按名称 / 别名匹配；匹配不上时标黄，承运商可以留空 |
| Shipper 区块 | RUBICON FOOD PRODUCTS, 180 BRODIE DRIVE… | — | 只做检查：发货方不是 Rubicon 时标黄 |
| `SKU{n}`、`UPC{n}`、`FlavorDesc{n}`、`UNSIZE{n}`、`CSSIZE{n}`、`CSQTY{n}`、`PTQTY{n}`（n = 1、2、3…，**行数不固定**，F22） | 见下表 | lines[] | 系统从 n = 1 开始往后读，直到没有对应字段为止，有几行读几行；见第 5 步的产品匹配；**箱数为空或为 0 的行跳过** |
| `CaseTotal`、`PalletTotal` | 1500、20 | — | 与各行合计核对，不一致时标黄 |
| 固定说明 + `Text1` | Ship FIFO only、Do not double stack、Appointments required、Lumper not approved、回传 POD / BOL 到 Shipment.BOL@sunberrylimited.com、McLane 预约罚款说明 | **shippingInstructions**（发货要求） | 带到 BOL 上打印（N20） |
| `Terms`、Approved by | As agreed、R.K. Sridharan | pdfImport.raw | 只保存原始值 |

> 字段名按样本的实际名称配置在模板里（规律为 `SKU{n}`）。F22 已确认订单行**不是固定 4 行**：系统按实际行数读取，不限行数。如果其它 PDF 的产品行不是表单字段（例如打印成表格文字），就走文字层兜底，按表头列位置逐行读取。以后表单改版、字段名变了，admin 在模板页修改映射即可，不用改代码。**仍需要 2–3 份不同产品组合的样本来验证（L19）。**

样本（McLane）的订单行：

| SKU | UPC | 产品 | 规格 | 箱数 | 托数 | 结果 |
|---|---|---|---|---|---|---|
| 000410317 | 856128004075 | MANGO JUICE 100% | 1 LITER, 12 PK | 空 | 0 | 跳过 |
| 000410327 | 856128004082 | GUAVA JUICE 100% | 1 LITER, 12 PK | 空 | 0 | 跳过 |
| 000426147 | 856128004174 | PASSION FRUIT JUICE 100% | 1 LITER, 12 PK | 750 | 10 | ✔ |
| 000426137 | 856128004464 | DRAGON FRUIT JUICE 100% | 1 LITER, 12 PK | 750 | 10 | ✔ |

**补全年份**：PDF 里的日期只有“月/日”，系统按以下规则补全年份：
- 先给 ReleaseDate 选离上传日期最近的年份（前后 6 个月以内）。
- CustomerPODate 应该 ≤ ReleaseDate。
- PickupDate 和 DeliverBy 应该 ≥ ReleaseDate。不满足时年份 +1（例如 Release 12/17/2026 → DeliverBy 补成 1/4/**2027**）。
- 补出来的年份显示为黄色，请 admin 确认。如果日期本身带年份，就直接使用。

**5. 自动匹配**
- **客户**：按模板的识别规则判断（见第 1 步）；识别不到时 admin 手选。
- **收货地址**：把 Deliver To 的文字和该客户的 ShipTo 做相似度匹配（名称 + 街道 + 城市 + 邮编），取最高分；ShipTo 的 shortLocation（例如 “Kissimmee, FL”）也参与匹配。
  - 匹配度低于阈值时标红，admin 可以从下拉中选择。
  - 也可以点击**“用 PDF 地址新建收货地址”**（N23）：系统预填名称、完整地址、城市、州、邮编、shortLocation（自动生成为 “City, ST”）、预约网址和收货说明，admin 确认后保存，并自动选中。
- **产品**：按以下顺序匹配：
  1. 客户 SKU（`items.fg.clientSku`，例如 Sunberry SKU `000426147`）。
  2. UPC（`items.fg.unitUpc`；如果没填，就和 `gtin14` 比较中间 11 位的商品代码，例如 GTIN `10856128004072` 和 UPC `856128004075` 都含有 `85612800407`）。
  3. 产品名 / 别名（`items.aliases`）。

  admin 手动选过一次的对应关系，可以勾选“记住这个映射”，把 SKU / UPC 写回物料主数据，下次自动匹配。
- **行内检查**（只提示，不阻止提交）：
  - `CSSIZE` / `UNSIZE` 和物料规格（size、unitsPerCase）不一致时提示。
  - `PTQTY` 不等于 箱数 ÷ casesPerPallet（75）时提示。
  - 非整托时提示。
- **第 2 页交叉核对**（N21，只提示）：
  - 识别 “PRO FORMA INVOICE” 页，读取各产品的 Quantity，与第 1 页的箱数逐项核对（产品名按别名匹配，例如 PASSIONFRUIT ↔ Passion Fruit）。
  - 核对 Pieces 总数（1500 Cases）和 CaseTotal。
  - 核对 Weight（43,500 LBS），与系统估算的箱数 × caseWeightLb 相差超过 5% 时提示。
  - 核对 FCE / SID 和物料主数据是否一致。

  第 2 页**不进入 BOL 打印 / 邮件文件包**，只作为原 PDF 的一部分保存。

**6. 订单已存在（同一个 Customer PO 再次下发）**（N18 + F21：需要提示 admin 介入）

- 系统识别到修订版或重复 PDF 时，**马上提醒 admin 介入**：仪表盘待办 + 邮件通知（收件人可在设置中配置）。admin 处理（更新 / 丢弃）之前，原订单显示“有待处理的修订”标记，不能对它生成新的 BOL。

真实数据中有这种情况：`ME10150724-01` 先以 Release `11-9462` 下发（各产品 300 / 450 / 300 / 450 箱），后来又以 `12-9506` 下发（750 / 750 箱）。系统按以下规则处理：
- **订单未发货**（open / confirmed，且没有已发货的 BOL）：草稿变成**“修订”草稿**，逐项显示和现有订单的差异，包括 Release No.、日期、地址、承运商和每个产品的箱数（新增 / 删除 / 数量变化）。admin 点“更新现有订单”后：
  - 覆盖订单内容，旧的 Release No. 记入 `releaseHistory[]`，订单历史记录这次的差异。
  - 新 PDF 也作为附件保存，旧附件保留。
  - 订单状态不变。如果已经有草稿 BOL，就标记“需按新订单更新”。
  - 给客户发“订单已更新”邮件。
- **已经部分或全部发货**：阻止提交，提示“该 PO 已发货，请联系 admin 手工处理”，并给出订单链接；同时通知 admin（F21）。
- **Release No. 和内容都相同**：提示“重复上传，无变化”，草稿不能提交。

**7. 核对与提交**
- 页面左右分栏：左边 PDF 预览（点击某个字段时，高亮 PDF 中对应的表单框 / 位置），右边是订单表单。
- 每个字段显示来源和置信度：
  - 绿色 = 从表单字段读取或精确匹配。
  - 黄色 = 从文字层抽取、模糊匹配或推算出的年份，需要确认。
  - 红色 = 未识别，必须填写。
- 提交前的校验与普通订单一致：Customer PO 必填，产品、箱数、地址必填；页面显示总箱数、托数、整托提示和交叉核对结果。
- 提交新订单后：订单状态直接为 **open**（admin 代客户下单，不需要再走接单审核）；`source = pdf`；原 PDF 作为订单附件保存，订单详情里可以随时打开。
- 提交后自动给客户发**“订单已收到”确认邮件**（N15），附订单摘要，收件人取客户配置的通知邮箱。
- 草稿可以保存、稍后再处理；也可以丢弃（丢弃记审计日志）。

**8. 模板维护**
- 后台“PDF 模板”页维护全局模板：
  - 客户识别关键字。
  - 表单字段名 → 订单字段的映射。
  - 订单行字段名的规律（例如 `SKU{n}`、`CSQTY{n}`）。
  - 文字层兜底用的标签 / 正则规则。
  - 第 2 页的识别关键字。
- 模板测试页：上传一份样本 PDF，实时查看每个字段读出来的结果、匹配结果和核对提示，调好后保存。

**9. 记录与统计**
- 后台“PDF 导入记录”列表：文件名、上传人、时间、识别出的客户和 PO、解析方式（表单字段 / 文字层 / 手工录入）、类型（新订单 / 修订）、状态（草稿 / 已提交 / 已丢弃）、自动识别率（自动填对的字段比例）。这些用于判断模板是否需要调整。

**并行期说明**（N16）：并行期内订单模块是 Excel 模式（只读），PDF 导入**只用来测试模板**（只生成草稿，不能提交）；订单模块切换到系统模式后才正式使用。

**以后可扩展（第一期不做）**：设一个专门收订单的邮箱（如 `orders@`），系统自动读取邮件附件生成草稿，admin 只需核对提交。

### 6.9 BOL（替代 `Master_BOL` + `BOL_<PO>` + CreateBOL 表单）

#### 6.9.1 创建

- 从订单生成：一张订单生成一张 BOL；订单拆分发货时生成多张。
- **表头自动带出**：
  - BOL #（系统按格式生成，可改）、SunBerry No.、Customer PO。
  - Ship To（完整地址快照）、Location 简称。
  - Must Deliver By、承运商。
- **手填**：Seal #、Trailer #、司机姓名（可选）。

#### 6.9.2 明细

- 每行字段：Serial、FCE、SID、产品、批号、日期、托盘号、箱数、托盘数。
  - FCE、SID 从成品主档带出。
- **自动拆托**（对应 AddButton）：输入 产品 + 批号 + 总箱数 → 按每托箱数（75）拆成多行，最后一行放余数。
- **批号选择**：
  - 下拉列出该产品当前有库存的批号及余额。
  - **系统按先进先出（最早批号先出）自动建议批号**，人工可改（Q-BOL-2）。
  - 批号余额不足时警告（不阻止）。
- 不再限制 22 行；PDF 自动分页。
- **托盘数**（Q-BOL-1 已确认**保留 Excel 写法**）：每行 `IF(J/153 > INT(J/75), ROUND(J/75,1), J/75)`，总计 `ROUNDUP(SUM, 0)`。
- **Pallet No.** 可选填；**Date** 默认带出该批号的生产日期（Q-BOL-5）。
- **合计**：总箱数；总托盘数；毛重 = `28.33 × 总箱数 + 50 × 总托盘数` lbs（参数可在设置里改）。
- **产品汇总**：按产品合计箱数（替代 M:N 的 GROUPBY），并与订单行比较，显示差异（多发 / 少发）。
- **拆单与人工介入**（F8：拆单发货时 admin 需要介入、人工确认，数据不按公式算时系统不能报错）：
  - **拆单**：从订单生成 BOL 时，admin 可以只选部分产品或部分箱数。订单的剩余量保留，以后再开 BOL。
  - **手工修改计算值**：每行托盘数、总托盘数、毛重、拆托方式（如一托不是 75 箱、两个产品拼一托）都可以手工改。
    - 改过的字段标“手工”图标，系统不再自动覆盖。
    - 必须填写原因，记入审计日志。
    - 可以一键“恢复公式值”。
  - **只警告，不报错**：以下情况都只弹出警告，admin 勾选“已确认”后照常保存和发货，确认人和时间写入 BOL 记录：
    - BOL 和订单数量不一致（多发 / 少发）。
    - 批号余额不足或会变成负数。
    - 非整托。
    - 手工改过的值和公式值不一样。
    - 一张 BOL 涉及多个订单行。
  - **发货后订单有剩余**：系统询问 admin 选“保留剩余待发”，或“按实发关闭订单”（需填原因）。

#### 6.9.3 状态

- draft → shipped → (cancelled)。
- **发货过账**：
  - 状态改为 shipped，记录发货日期。
  - 按每行的批号生成 SHIPPING 流水（带 Customer PO）。
  - 更新订单的发货日期和状态。
  - 以上在同一个事务内完成。
- **取消已发货的 BOL**：生成冲销流水，订单状态回退。
- 发货后的 BOL 锁定（对应 Excel 中 N1=YES 时冻结汇总）。

#### 6.9.4 打印 PDF

- 版式与 `Master_BOL` 一致：
  - 抬头 “Sunberry Limited, LLC C/O Rubicon Food Products…”，**按客户配置**（Q-BOL-4）。
  - 明细表、托盘数、毛重。
  - **发货要求**：订单有 shippingInstructions（如 FIFO、不可双层堆放、须预约、回传 POD 邮箱）时，打印在明细表下方（N20）。
  - 签名区：Driver's Signature、Print Name、Transport Company、Trailer#、Date。
- 签字版回传（Q-BOL-3）：继续纸质签字，扫描后上传为 BOL 附件（对应 Daily Task 中“收集已发 BOL”）；不做电子签名。
- 发货后自动邮件通知客户并附 BOL PDF（Q-BOL-6）。
- 第一期不打印箱唛和托盘标签（Q-BOL-7）。

#### 6.9.5 页面

- BOL 列表：编号、PO、客户、地址、承运商、状态、箱数、托数、发货日期；Completed 状态用颜色区分（对应 Excel 的 tab 颜色）。
- BOL 编辑页、打印预览。

#### 6.9.6 退货（F7：发货后可能退回）

- **入口**：BOL 详情或订单详情 → “登记退货”。
- **填写**：
  - 退货日期。
  - 退回的行：产品、批号、箱数（不能超过该 BOL 该批号的已发箱数）。
  - 原因（损坏 / 拒收 / 多发 / 质量问题 / 其它）、备注、附件（照片、签收单）。
- **处理方式**（admin 每行选择）：
  - **退回入库**：生成 RETURN（+）流水，回到原批号，可以再发货。
  - **报废**：生成 RETURN（+）后立即生成 SCRAP（−）。库存最终不变，但留下完整记录。
- **对订单的影响**：
  - 默认不重开订单。
  - admin 可以勾选“需要补发”：订单剩余量加回退货箱数，状态回到 partially_shipped，可以再开 BOL。
- **对发票的影响**：代工费按生产箱数计费，退货不影响已开的代工费 / 原料费发票。
- **编号**：`RT-YYYYMMDD-NN`。
- **状态**：草稿 → 已过账 → （已作废，生成冲销流水）。
- **客户可见**：在订单 / BOL 详情中显示退货记录（按权限）。
- **报表**：退货汇总（按产品、原因、月份）。

### 6.10 报表（替代各透视表页）

| 报表 | 替代 Excel | 内容 / 计算 | 客户可见 |
|---|---|---|---|
| 成品库存 | Inventory Balance、DASHBOARD 第 2–5 行 | 每个成品：Total、Allocated、Today Req、Free Stock = max(Total−Allocated, 0)、Need To Produce = max(Allocated−Total, 0)；Today Req > Total 标红 | copack 本客户 |
| 物料余额（客户寄存） | Material Balance | 按 类别 / 编码 / 物料 / 单位 汇总 ΣsignedQty；纸盒 /7000 = 卷、/5 = 托、/12 = 可产箱数；Helicap /105000 = 托；浓缩汁 kg/桶规格 = 桶、/4 = 托；负数标红 | copack 本客户（按权限，默认开） |
| 托盘占用 | Pallet Qty_FG / RM | 成品 ROUNDUP(箱/75)；原料 ROUNDUP(ROUNDUP(kg/每单位kg)/每托单位)；合计 | copack |
| 生产汇总 | Production_Summary | 日期 × 产品 × 批号 × 箱数；每日文本 | copack |
| 出货汇总 | Shipping Summary | 日期 × 产品 × 批号 × PO × 箱数；每日文本 “BOL #PO (产品…)” | copack |
| 原料需求计划 | Raw Mat Request | 已升级为“生产计划”页面，见 6.6.5（按配方计算，含预估占用和缺口） | admin |
| 原料预估占用 | — | 每个物料：实际库存、预估占用、预估可用、缺口；可下钻到占用它的订单（6.6.5） | admin；客户按权限 |
| 退货汇总 | — | 按产品、原因、月份统计退货箱数和处理方式 | admin；客户按权限 |
| 损耗分析 | 生产备注 | 按产品 / 月统计纸盒损耗、果汁损耗 | admin |
| 提货 / 生产日历 | ExportCalendarJson 宏 | 见 6.7.4 | admin；copack 看本客户提货 |

- 所有报表都支持：日期筛选、客户筛选（admin，限其客户范围）、导出 Excel / PDF（需要导出权限）。

#### 6.10.1 数据中心（F9：数据界面要有筛选，能展示和下载数据）

- **数据集**：库存流水、库存余额（含预估占用）、订单、订单行、BOL 明细、生产单、生产领料、退货、发票、发票行、对账结果、审计日志（仅 superadmin）。
- **操作**：
  - 选择要显示的列；多条件筛选（日期范围、客户、产品、批号、类型、状态、PO、承运商、关键字…）。
  - 排序；按任意列分组汇总（合计、计数）。
  - 表格分页展示；点一行可以跳到对应单据。
- **下载**：把当前筛选结果导出为 Excel / CSV，最多 10 万行（需要导出权限）。导出操作记入审计日志。
- **保存视图**：常用的列和筛选可以保存为“我的视图”。superadmin 可以把视图共享给其他用户。
- **权限**：数据集按模块权限显示；所有数据都受客户范围限制（client 只看本客户，admin 只看其客户范围）。

### 6.11 仪表盘（登录后首页）

- **admin**：
  - 卡片：今日需求 vs 库存（缺口产品数）、待接单数、待确认提货数、今日待发 BOL、本周产量（箱）、本周出货（箱）、负库存物料数、本周发票状态。
  - 图表：近 30 天生产 / 出货趋势，各产品库存与需求对比。
  - 异常列表：负库存、损耗超阈值、并行期对账差异、导入异常队列。
- **copack 客户**：我的订单状态分布、各产品 Free Stock、最近 BOL、最近发票、寄存原料低库存提醒（按权限）。
- **客户视图**（F23：superadmin 需要看到每个客户的全部数据，如库存结余）：
  - 后台顶部有“客户切换”下拉框，选中某个客户后，所有后台页面只显示该客户的数据；选“全部客户”恢复。
  - 客户视图页 `/admin/clients/:id/overview` 把一个客户的数据集中在一页：
    - 成品库存结余（实际 / 已分配 / 可用 / 需生产）。
    - 寄存原料结余（实际 / 预估占用 / 预估可用 / 缺口）。
    - 未完成订单及其检查结果、近期生产、近期 BOL、退货。
    - 发票及付款状态、对账状态。
  - 每块数据都可以下钻、导出。
  - superadmin 始终可用；admin 只能看其客户范围内的客户。

### 6.12 发票（替代 Invoicing 表单 + `Invoice_*` 页 + Table3）

#### 6.12.1 生成

- 选客户、期间（默认上周一到今天，与 VBA 一致）、发票类型（可以多选，一次生成）。
- **触发方式**（Q-INV-1）：每周由 admin 手动生成；系统在每周一提醒上周发票未生成。
- **并行期就正式开票**（N10）：发票模块从第一天起是系统模式，Excel 不再开票。因为并行期的生产和领料数据来自 Excel 同步，生成发票前系统会检查：
  - 最后一次成功同步的时间晚于发票期末；
  - 该期间没有未处理的导入异常；
  - 最近一次对账没有差异。
  任一条件不满足时显示警告，admin 确认后才能生成。
- **期间校验**：结束 ≥ 开始，且跨度 ≤ 7 天（可配置）；与已有同类型发票期间重叠时警告，需确认后继续。

#### 6.12.2 发票类型

| 类型 | 行项目来源 | 单价 | 编号 |
|---|---|---|---|
| COPACK 代工费 | 期间内 PRODUCTION 流水，按产品 + 批号汇总箱数 | 客户代工费，按客户 + 产品配置并带生效日期（Tomato 3.50，其余 2.70） | `RP{期末YYMMDD}` |
| RAW_MATERIAL 原料费 | 期间内 ISSUE 流水中 `suppliedBy = rubicon` 的物料，按物料汇总 | 生效的标准价 × (1 + 10%)，保留 2 位小数；标准价由财务每季度维护 | `RP{YYMMDD}-2` |

（6 周仓储发票已确认移除，Q-INV-3；buyer 销售发票已确认移除，F1。）

#### 6.12.3 字段与规则

- 抬头字段：
  - 供应方（Rubicon 名称和地址）、买方（客户账单地址）、联系人。
  - Production Date = 期末；Invoice Date = 期末 + 3 天；Due Date = 开票日 + 30 天。
  - Terms / Delivery Mode / Shipment Status（默认 N/A）。
- 小计、税（默认 CAD、不收税，按客户配置，Q-INV-4）、合计。**不显示金额英文大写**（F18：Excel 中 `#REF!` 的大写金额、6 周仓储、失效外部链接都不要）。
- 状态：draft → issued（锁定行项目）→ sent → void。void 的发票保留编号，不复用。不需要第二人审核（Q-INV-6）。
- 付款状态（Q-INV-7）：只记录 unpaid / paid（手工标记），不做应收账款。
- **PDF**：版式与 Excel 发票一致；可以合并代工费 + 原料费两张为一个 PDF（与 VBA 导出方式一致）。
- **邮件**：收件人取客户配置（替代宏里写死的 Deepu + 4 个抄送）；发送前先预览；记录发送时间。
- **发票日志**：替代 Table3。列：开始日期、结束日期、周数（`WEEKNUM(start, 2)`）、代工费金额、原料费金额、箱数、备注（如 “overcharged, corrected”）。
- **更正**（Q-INV-5）：已发出的发票不能修改，只能**作废后重开**；已开票的生产单锁定。
- 不导出、不同步到 Sage（Q-INT-1）。

### 6.13 （已移除）6 周仓储计费

已确认（Q-INV-3）第一期不做。Excel 的计算逻辑保留在 `excel-logic-spec.md` 2.4 节，以后需要时可直接实现。

### 6.14 盘点（手稿第 6 项：scan 数据导入、打货、入货）

#### 6.14.1 流程

1. **新建盘点单**：名称、客户、范围（类别 / 物料 / 全部）、盘点日期、类型（每日抽盘 / 每月全盘，Q-CNT-7）。**一律明盘**（Q-CNT-2）：屏幕显示每个 物料 + 批号 的账面数，员工核对后点“确认”，不一致时改为实盘数。
2. **记录账面数**：开始盘点时记录每个 物料 + 批号 的账面数量。盘点期间**不冻结出入库**，按盘点日期截点计算差异（Q-CNT-8）。
3. **录入**（三种方式可以混用）：
   - **扫码枪**：USB 键盘模式。页面上有一个始终聚焦的输入框，识别回车结束符；扫到 GTIN 或物料编码就定位物料，再扫批号（或手输），最后输数量（默认 1 箱，可改），然后回车。
   - **手机摄像头**：`@zxing/browser` 识别 EAN-13、GTIN-14（ITF-14）、Code128、QR；连续扫码模式，带声音和震动反馈。
   - **文件导入**：上传盘点机或 Excel 导出的 CSV / XLSX（模板列：sageCode 或 gtin、lotCode、qty、unit），预览后校验再导入。
   - 同一物料 + 批号多次扫描时累加，并记录每次扫描明细（扫描人、时间、来源）。
4. **差异审核**：表格显示系统数、实盘数、差异、差异率；支持复盘（对单行重新计数）。
5. **审批**：admin 审批后，系统对每个差异生成 ADJUSTMENT 流水（`ref = stockCount`），盘点单锁定。
6. **报表**：盘点差异报告（PDF / Excel）。

#### 6.14.2 “打货 / 入货”的扫码

- **入货**（收货）：收货表单支持扫码定位物料。
- **打货**（出货拣货）：BOL 页面提供**可选**的扫码核对，即扫托盘或箱上的码，与 BOL 明细比对，提示多扫或少扫（Q-CNT-4）。

#### 6.14.3 已确认 / 待提供

- 盘点粒度：**物料 + 批号**（Q-CNT-1）；第一期不打印 SSCC 托盘标签（Q-CNT-3）。
- 设备：扫码枪 + 手机都支持，需要在线（仓库 Wi-Fi，Q-CNT-6）。
- 条码类型（箱、托盘、原料桶上的条码、批号是否有条码）：**需要你提供实物照片或样本**（Q-CNT-5，见第 20 节），阶段 8 开始前确认。在此之前按 GTIN-14 / EAN-13 / Code128 + 手工输入兜底设计。

### 6.15 每日 Excel 同步（并行期）— 详见第 15 节

页面：
- “数据同步”：上传文件、查看历次导入、导入报告、异常队列、对账结果。
- “模块切换”：在设置中，按模块从 Excel 模式切换到系统模式。

### 6.16 通知与邮件

| 事件 | 收件人 | 内容 |
|---|---|---|
| 欢迎 / 重置密码 / MFA 被重置 | 用户 | 设置密码链接；MFA 重置通知 |
| 客户下单 | admin 组 | 订单摘要 + 链接 |
| 订单接单 / 拒绝 / 确认提货 / 发货 | 客户下单人 + 客户通知列表 | 状态、提货时间、BOL PDF |
| **每日出货邮件**（替代 Daily Task “Send daily shipout email”） | 客户 dailyEmails | 当日出货：“BOL #PO (产品 箱数, …)” |
| **每日生产摘要** | 客户 dailyEmails | “Lot Code #… (产品) N cs [日期]” |
| 发票 | 客户 invoiceEmails | PDF 附件 |
| 每日同步未完成 / 对账有差异 | admin | 提醒 |
| 联系表单 | admin | 留言内容 |

- **每日邮件**（Q-NOT-1 + N2）：每天**同步完成后**自动生成出货 / 生产摘要**草稿**（并行期同步时间为 16:30），admin 确认后发送；切换到系统录入后，草稿固定在 17:00 生成。
- 第一期不做站内通知（Q-NOT-2）。
- 发件：**SendGrid**（N12）。预计邮件量很小（每日摘要、订单通知、每周发票、密码 / MFA 邮件，每天几十封以内）。SendGrid 的免费额度政策近年有调整，开通账号时确认当前套餐；如果没有免费额度，入门付费套餐约 US$20/月。

### 6.17 系统设置与审计

- **设置**（superadmin）：
  - 每托箱数（75）、托盘重量（50 lb）、每箱重量默认值（28.33 lb）、lb→kg（0.45359237）。
  - 吸管条系数（146e-6）、缠绕膜公式参数、Open Orders 截止天数（2）。
  - 发票最大期间（7 天）、损耗阈值（5%）、月结锁账开关。
  - 成本常量：代工费 2.46、运费参数、USD/CAD 汇率（手动维护）、包材单价。
  - 编号规则、邮件服务、公司信息（抬头）。
- **审计日志**：
  - 记录所有写操作和安全事件（登录、MFA 绑定 / 重置、权限变化）：谁、何时、哪个模块、操作、前后差异（diff）、IP。
  - 可按用户、模块、日期查询。
  - 保留 2 年（Q-SEC-4）。

---

## 7. 数据模型（MongoDB）

> 约定：所有集合都有 `createdAt / updatedAt / createdBy / updatedBy`；金额用 Decimal128（或整数分）避免浮点误差；数量用 Number（保留 4 位小数）。

```
users
  { email(unique, lowercase), passwordHash, passwordHistory[3], name, role: superadmin|admin|client,
    clientId?, permissionTemplateId?, permissions{ <module>: none|view|edit }, canExport, clientScope: all|[clientId],
    permVersion, status: active|disabled, mustChangePassword,
    mfa{ enabled, secretEnc, enrolledAt, recoveryCodeHashes[], trustedDevices[{hash, expiresAt}] },
    failedLogins, lockedUntil?, tokenVersion, lastLoginAt }
  idx: email(unique), clientId

permissionTemplates { name, role: admin|client, permissions{ <module>: none|view|edit }, canExport, builtIn, updatedBy }

savedViews       { ownerId, dataset, name, columns[], filters, sort, groupBy?, sharedWith[userId] }

clients
  { code(unique), name, clientType: copack, status, billingAddress{...}, contacts[{name,email,phone,role}],
    currency, copackFee, rmMarkupPct,
    invoiceTerms{invoiceDays, dueDays}, taxConfig{...}, invoiceEmails{to[],cc[]}, dailyEmails{to[],cc[]},
    numbering{bolPrefix, lpoPrefix}, portalSettings{showConsignedMaterials, showProduction, showSpecs},
    bolHeader{line1,line2,line3} }

shipToLocations
  { clientId, locationNo, name, fullAddress, city, state, postalCode, country, shortLocation,
    contact, receivingHours, appointmentUrl?, notes, active }
  idx: (clientId, name) unique

carriers        { name(unique), aliases[], contact, active }

items
  { clientId?, sageCode(unique, 界面显示 Item Code), name, aliases[], type: FG|RM|PKG, category, suppliedBy: client|rubicon,
    productLine?("1L" | "Organic 200ml"), warehouseId?(预留),
    baseUnit, packUnit?, packSizeKg?, unitsPerPallet?, rollSize?,
    fg?{ size, unitsPerCase, casesPerPallet, caseWeightLb, gtin14, unitUpc?, clientSku?, fce, sid, shortName, language, bolSortOrder },
    dataStatus: dummy|verified, active }
  idx: sageCode(unique), (clientId,type,active), fg.gtin14, aliases (text)

prices
  { clientId?, itemId, priceType: copack|rm_standard, price(Decimal128), currency, effectiveFrom, effectiveTo?, label }
  idx: (itemId, priceType, clientId, effectiveFrom) unique

recipes
  { fgItemId, version, status, batchSizeKg, lossLitersPerBatch(默认 400，admin 可改，F11), expectedCasesPerBatch,
    components[{ itemId, role, percent?, kgPerBatch?, brix?, acidity?, countsAsJuice?, fruitType?, unitPrice? }],
    specs{ brixMin, brixMax, acidMin, acidMax, vitC, pH, flavour, homogenizePsi },
    computed{ density, liters, gallons, brix, acidity, juiceContent, costPerCase, ... },
    cost{ packaging[], copackFee, transport, fxUsdCad, marginPct, retailMarginPct },
    generatedBy, approvedBy, revisionDate, revisionNo }
  idx: (fgItemId, version) unique, (fgItemId, status)

lots            { lotCode, itemId, clientId, productionDate, month, seq, productionRunIds[] }
  idx: (itemId, lotCode) unique

productionRuns
  { runNo, date, clientId, fgItemId, recipeId, recipeVersion, lotCode, cases, batches,
    juiceMixL, juiceUsedL, lossGainL, lossGainPct,
    paper{itemId, qty, lossPcs, lossPct}, cap{itemId, qty}, strip{itemId, qtyKg},
    tray{itemId, qty}, pallet{itemId, qty}, wrap{itemId, qty},
    materials[{ itemId, suggestedQty, actualQty, reason? }],
    remarks, attachments[fileId], shift?, line?, status: draft|posted|voided, postedAt, postedBy, voidedAt, voidReason,
    transactionIds[], invoicedIn?: invoiceId, source: system|excel }

inventoryTransactions   // 不可变
  { txnNo, date, movementType, sign, clientId?, itemId,
    itemSnapshot{ sageCode, name, category, unit, suppliedBy },
    packQty?, packSizeKg?, qty, signedQty, unit, lotCode?, customerPO?,
    ref{ type: productionRun|bol|receipt|sample|adjustment|stockCount|openStock|return|scrap|excelImport, id },
    reversalOf?, reversedBy?, remarks, internalRemarks, reason?(调整必填), recipient?(样品), deliveryNoteNo?, attachments[],
    source: system|excel, sourceWorkbook?(bol1L|prod1L|organic200ml), excelRowHash?, importJobId? }
  idx: (clientId, itemId, date), (itemId, lotCode), (ref.type, ref.id), excelRowHash(unique, sparse), date

inventoryBalances
  { clientId?, itemId, lotCode?, onHand, lastTxnAt }
  idx: (clientId, itemId, lotCode) unique

// 预估占用不存流水；按需实时计算（订单 / 生产 / 配方变化时重算），结果缓存在此集合
materialReservations
  { clientId, itemId, reservedQty, unit, breakdown[{ orderId, fgItemId, casesToProduce, qty }], computedAt }
  idx: (clientId, itemId) unique

orders
  { orderNo, clientId, customerPO, clientOrderNo, releaseHistory[{ releaseNo, at, pdfImportId }],
    customerPODate?, releaseDate?, endCustomer?{ name, locationId, address, contact, email },
    shipToId, shipToSnapshot, mustDeliverBy, requestedPickupDate?,
    confirmedPickupAt?, confirmedPickupText? (Excel 中有 “8am to 3pm” 这类文本), carrierId?, carrierContact?{ name, email },
    shippingInstructions?,
    status: submitted|open|confirmed|partially_shipped|shipped|cancelled|rejected,
    lines[{ itemId, cases, shippedCases, returnedCases, check?{ fgStatus: ok|need_production, casesToProduce, materialStatus: ok|short|no_recipe, shortages[{itemId, qty}] } }],
    totalCases, shippedAt?, bolIds[], returnIds[], remarks, closedShort?{ at, by, reason }, pendingRevisionImportId?,
    source: portal|admin|excel|pdf, attachmentFileIds[](原 PDF，修订时追加), pdfImportIds[], submittedBy, history[{at, by, action, diff}] }
  idx: (clientId, customerPO) unique, (status, mustDeliverBy), confirmedPickupAt

bols
  { bolNo(unique), orderId, clientId, customerPO, clientOrderNo, shipTo{snapshot}, shortLocation,
    mustDeliverBy, sealNo, carrierId, trailerNo, driverName,
    lines[{ serial, itemId, fce, sid, lotCode, date, palletNo, cases, pallets, palletsManual?: bool }],
    totals{ cases, pallets, grossWeightLb }, manualOverrides[{ field, formulaValue, value, reason, by, at }],
    acknowledgedWarnings[{ code, message, by, at }], summaryByItem[{itemId, cases}],
    status: draft|shipped|cancelled, shippedAt, transactionIds[], pdfFileId, signedCopyFileId?, source }

returns
  { returnNo(unique, RT-YYYYMMDD-NN), clientId, bolId, orderId, date,
    lines[{ itemId, lotCode, cases, disposition: restock|scrap }], reason, remarks, attachments[],
    reship: bool, status: draft|posted|voided, transactionIds[], postedBy, postedAt }

invoices
  { lpoNo(unique), clientId, type: COPACK|RAW_MATERIAL, periodStart, periodEnd, weekNo,
    productionDate, invoiceDate, dueDate, currency,
    lines[{ itemId?, description, lotCode?, qty, unit, unitPrice, amount }],
    subtotal, tax[{name, rate, amount}], total,
    status: draft|issued|sent|void, paymentStatus: unpaid|paid, paidAt?, voidReason?, pdfFileId, emailedAt, emailedTo[], remarks,
    sourceTxnIds[] | sourceRunIds[] }
  idx: (clientId, type, periodStart, periodEnd)

stockCounts
  { countNo, name, clientId?, scope{ categories[], itemIds[] }, countType: daily_spot|monthly_full, countDate,
    status: draft|counting|review|approved|cancelled,
    lines[{ itemId, lotCode?, systemQty, countedQty, variance, recountQty? }],
    scans[{ itemId, lotCode?, qty, source: gun|camera|import, by, at, raw }],
    approvedBy, approvedAt, adjustmentTxnIds[] }

importJobs
  { type: template|excelDailySync, fileIds[], status, startedBy|apiKeyId, startedAt, finishedAt,
    stats{ inserted, updated, reversed, skipped, errors }, reconciliation[{itemId, excelQty, systemQty, diff}],
    errors[{ sheet, row, message, raw }] }

importExceptions { importJobId, sheet, row, raw, reason, status: open|fixed|ignored, resolvedBy }
pdfOrderTemplates
  { scope: global|client, clientId?, name, active,
    clientDetect[{ keywords[], clientId }],
    formFields{ customerPO, clientOrderNo, customerPODate, releaseDate, requestedPickupDate, mustDeliverBy,
                carrierName, carrierContact[], buyerBlock[], deliverToBlock[], notes[], caseTotal, palletTotal: <AcroForm 字段名> },
    formLines{ pattern: "{field}{n}", startAt: 1, maxRows: null(不限，读到没有字段为止), sku: "SKU{n}", upc: "UPC{n}", desc, unitSize, caseSize, cases: "CSQTY{n}", pallets: "PTQTY{n}" },
    textFallback{ field: { method: label|regex, label?, regex?, page? } },
    proForma{ detectKeywords[], checkQty: bool, checkWeightTolerancePct: 5 },
    sampleFileId?, updatedBy }

pdfImports
  { fileId, fileName, uploadedBy, uploadedAt, clientId?, templateId?,
    parseMethod: form|text|manual, kind: new|revision|duplicate, existingOrderId?, diff?,
    raw{ fieldName: value }, extracted{ field: { value, confidence, source: form|text|inferred|manual, page, box } },
    lines[{ sku, upc, rawText, cases, pallets, itemId?, matchType: clientSku|upc|alias|manual|none, confidence, warnings[] }],
    checks[{ type: totals|pallets|size|proFormaQty|proFormaWeight|fceSid|filenamePO|shipper, ok, message }],
    status: draft|submitted|discarded, orderId?, autoFillRate, discardedReason? }

moduleModes      { module: inventory|orders|bols|production|invoices, mode: excel|system, switchedAt, switchedBy }
periodLocks      { month("2027-01"), lockedAt, lockedBy }
counters         { key("BOL:SB:20260825" | "LOT:SEQ" | "LPO:SB:261212" | "RT:20261220"), seq }
settings         { key, value }
auditLogs        { at, userId, role, clientId?, module, action, entityId, diff, ip, userAgent }   // TTL 2 年
contactMessages  { name, company, email, phone, message, intent, status, createdAt }
cmsBlocks        { page("home"|"privacy"), type: hero|text_image|features|steps|logos|contact, order, visible,
                   draft{ title, body, imageFileId, buttons[] }, published{...}, publishedAt, history[{at, by, snapshot}] }
dailyEmailDrafts { clientId, date, type: shipping|production, body, status: draft|sent|skipped, sentAt, sentBy }
files            { storageKey(COS), name, mime, size, purpose, ownerClientId?, uploadedBy }
apiKeys          { name, hash, scopes[import], lastUsedAt, active }
backups          { at, storageKey(COS), sizeBytes, collections, status, error? }
passwordResetTokens { userId, tokenHash, expiresAt, usedAt }   // TTL
refreshTokens    { userId, tokenHash, expiresAt, revokedAt }    // TTL
```

---

## 8. 编号规则（系统按现有格式自动生成）

| 单据 | 格式 | 示例 | 计数规则 | 并发 |
|---|---|---|---|---|
| BOL | `{bolPrefix}/YYYY/MMDD-NNN` | `RUB-SB/2026/0825-003` | 按客户 + **日期**，每天从 001 开始；日期取 BOL 创建日（N9） | `counters` 原子 `$inc` |
| 批号 | `MM/YY/RMM-NNN` | `12/26/R12-960` | MM/YY = 生产月 / 年；RMM = R + 月；NNN = **全局递增**，接续 Excel 最后的号（N9） | 同上 |
| 批号复用 | — | `01/24/R01-303` 在 Excel 里用了多天 | 同一成品同一个月沿用同一个批号，新月份或新配方版本才生成新号（N9） | — |
| 代工费 LPO | `{lpoPrefix}YYMMDD` | `RP261212` | 期末日期 | 唯一索引 |
| 原料费 LPO | `{lpoPrefix}YYMMDD-2` | `RP261212-2` | 同上 | |
| 退货单号 | `RT-YYYYMMDD-NN` | `RT-20261220-01` | 按日期，每天从 01 开始（F7） | 原子计数器 |
| 订单内部号 | `SO-YYYY-NNNNN` | — | 系统内部用 | |
| 生产单号 | `PR-YYYYMMDD-NN` | — | 系统内部用 | |
| 盘点单号 | `SC-YYYYMMDD-NN` | — | 系统内部用 | |

- 保存前 admin 可以修改 BOL 号和批号（保留 Excel 的灵活性），由唯一索引防止重复。
- 每个客户配置自己的发票前缀，避免冲突（N9）。
- Organic 200ml 线与 1L 使用同一套编号规则（工作簿格式相同）。

---

## 9. 计算规则汇总（从 Excel 迁移）

所有计算由后端 `domain/calculations/*.ts` 实现，**每条规则都有单元测试**，测试数据直接取自 Excel 里的真实行。

### 9.1 库存与单位

| 规则 | 公式 | Excel 来源 |
|---|---|---|
| 带符号数量 | `signedQty = sign(movementType) × qty`（ADJUSTMENT 保留输入的正负） | MatRec M 列 |
| 桶 / 罐换算 | `qty(kg) = packQty × packSizeKg` | MatRec L 列 |
| 单位显示 | Drum / Pail → Kg | MatRec H 列 |
| 成品托数 | `ROUNDUP(箱数 / 75)` | Pallet Qty_FG |
| 原料托数 | `ROUNDUP(ROUNDUP(kg/每单位kg) / 每托单位数)`，负数按 0 | Pallet Qty_RM |
| 纸盒换算 | 张 / 7000 = 卷；卷 / 5 = 托；张 / 12 = 可产箱数 | Material Balance |
| Helicap | 个 / 105000 = 托 | Material Balance |
| 浓缩汁 | kg / 桶规格 = 桶；桶 / 4 = 托 | Material Balance |

### 9.2 生产

| 规则 | 公式 | 来源 |
|---|---|---|
| 批次数 | `MROUND(cases / expectedCasesPerBatch, 0.5)` | FP.Quan_AfterUpdate |
| 理论果汁量 | `ROUND(MROUND(batchLiters,1) × batches)` | 同上 |
| 实际用量 | `ROUND(cases × 12)` | 同上 |
| 损耗 / 增益 | `totalMix − used`；% = `|差| / totalMix × 100`（2 位小数） | 同上 |
| 原料建议量 | `kgPerBatch × batches`；> 150 → `MROUND(,1)`，否则 `MROUND(,0.1)` | 同上 |
| 纸盒损耗 | `paper − cases × 12`；% = `/(cases × 12) × 100` | FP.OKButton |
| 瓶盖 | `= paper` | 同上 |
| 吸管条 kg | `paper × 146 / 1,000,000` | 同上 |
| 缠绕膜 | `(48 + 40) × 2 × 2.54 / 1000 × 25 × pallets` | 同上 |

### 9.3 配方（以 Mango 页为例）

| 规则 | 公式 |
|---|---|
| 水 % | `100 − Σ 其它%` |
| 每批 kg | `batchSizeKg × % / 100` |
| 每箱克数 | `12 × density × % × 10` |
| 桶数 | `kg / 桶规格` |
| Brix | `Σ (原料Brix × % / 100)` |
| 酸度 | `Σ (% / 100 × 原料酸度)`（只计柠檬酸、苹果酸，不计抗坏血酸） |
| 果汁含量 | `Σ (计入果汁的原料Brix贡献) / 100% 果汁Brix(按果汁类型)` |
| 密度 | `Brix / (258.6 − (Brix / 258.2) × 227.1) + 1` |
| 升数 | `总kg / 密度`；加仑 = 升 / 3.78 |
| 预期箱数 / 每批箱数 | `(升 − lossLitersPerBatch) / 12`（生产计算和原料需求计划统一用该产品的损耗值，**默认统一 400 L**，F11；Excel 原来分别用 400 和 500） |
| 规格 | Brix `ROUND(Q30,1) ± 0.2`；酸度 `ROUND(S30,2) ± 0.02` |
| 果汁成本 / 箱 | `Σ(单价 × kg / 升数 × 12)` + 3% 损耗 |
| 包材成本 / 箱 | 纸盒 0.14×12 + 瓶盖 0.025×12 + 箱 0.38 + 托盘 15/75，再加 3% 损耗 |
| 总成本 / 箱 | 果汁 + 包材 + 代工费 2.46 + 运输 1400/18/75 |
| 售价 | 成本 / (1 − 30%)；零售 = 单价 / (1 − 40%)；USD = CAD / 1.32 |

> 每批损耗由 admin 按产品填写（Q-PRD-4）；成本常量（2.46 代工费、1400 运费、1.32 汇率、包材单价）在系统设置中维护，汇率手动更新（Q-PRD-5）。

### 9.4 订单 / BOL

| 规则 | 公式 |
|---|---|
| 订单合计 | `Σ lines.cases` |
| 拆托 | 每行 `min(剩余, 75)`，循环到剩余为 0 |
| 行托盘数 | `IF(J/153 > INT(J/75), ROUND(J/75,1), J/75)`（Q-BOL-1 确认保留） |
| 总托盘数 | `ROUNDUP(Σ 行托盘数, 0)` |
| 毛重 lbs | `28.33 × 总箱数 + 50 × 总托盘数` |
| Allocated | 未发货订单（open / confirmed / partially_shipped）的剩余箱数之和 |
| 截止日前需求 | `SUMIF(confirmedDate ≤ dueDate)`（默认 dueDate = 今天 + 2） |
| Free Stock | `max(onHand − allocated, 0)` |
| Need To Produce | `max(allocated − onHand, 0)` |
| 原料预估占用（F5） | 对每个成品：`batches = CEILING(NeedToProduce / expectedCasesPerBatch, 0.5)`；原料 = `batches × kgPerBatch`；纸盒 = 箱 × 12；瓶盖 = 纸盒；吸管条 = 纸盒 × 146e-6；托盘纸 / 托盘 = `ROUNDUP(箱 / 75)`；按物料求和 |
| 原料预估可用 | `onHand − reserved`；< 0 即为缺口 |
| 新订单检查（F6） | 成品：`本单行箱数 ≤ onHand − 其它订单 allocated`；原料：本单需生产部分换算的原料 ≤ 预估可用（不含本单） |
| 手工覆盖（F8） | 托数 / 毛重等计算值可手工改，保存原公式值和原因；报表用手工值 |

### 9.5 发票

| 规则 | 公式 |
|---|---|
| 代工费行 | `Σ PRODUCTION 箱数(产品, 批号) × 单价` |
| 原料费单价 | `ROUND((1 + 10%) × 标准价, 2)` |
| 原料费行 | `ROUND(消耗量, 2) × 单价` |
| 日期 | 开票日 = 期末 + 3；到期 = 开票日 + 30 |
| 周数 | `WEEKNUM(start, 2)`（周一为一周开始） |

---

## 10. API 清单（`/api/v1`，Swagger 在 `/api/docs`）

| 模块 | 接口 |
|---|---|
| auth | `POST login`（第一步：密码）、`POST login/mfa`（第二步：动态码或恢复码）、`POST mfa/enroll`（返回二维码）、`POST mfa/verify-enroll`、`POST mfa/recovery-codes/regenerate`、`POST refresh`、`POST logout`、`POST forgot-password`、`POST reset-password`、`POST change-password`、`GET me` |
| users | `GET/POST /users`、`GET/PATCH /users/:id`、`POST /users/:id/disable`、`POST /users/:id/reset-password`、`POST /users/:id/reset-mfa`；`GET/PUT /users/:id/permissions`（superadmin） |
| permission-templates | CRUD（superadmin）；`POST /permission-templates/:id/apply`（批量应用到用户） |
| clients | CRUD；`GET /clients/:id/summary`；`GET /clients/:id/overview`（客户视图，F23） |
| ship-to | CRUD（`?clientId`） |
| carriers | CRUD |
| items | CRUD；`GET /items/lookup?code=`（按编码、GTIN、别名定位，扫码用） |
| prices | CRUD；`GET /prices/effective?itemId&type&date` |
| recipes | CRUD；`POST /recipes/:id/versions`；`POST /recipes/:id/copy`；`POST /recipes/:id/activate`；`POST /recipes/:id/calculate`；`GET /recipes/:id/compare?with=`；`GET /recipes/:id/batch-sheet.pdf`；`POST /products/wizard`（新产品 + 配方） |
| planning | `POST /planning/calculate`（产品 + 箱数 → 原料需求、占用、缺口）；`GET /planning/from-open-orders`；`GET /planning/reservations?clientId`；`POST /planning/order-check`（订单行检查） |
| lots | `GET /lots?itemId`（含余额）；`POST /lots/next`（预生成批号） |
| inventory | `GET /inventory/transactions`；`POST /inventory/transactions`（RECEIVING / SAMPLE / ADJUSTMENT / OPEN_STOCK，带 `confirmWarnings`）；`POST /inventory/transactions/:id/reverse`；`GET /inventory/balances`；`POST /inventory/precheck` |
| production | CRUD；`POST /production-runs/preview`；`POST /production-runs/:id/post`；`POST /production-runs/:id/void` |
| orders | CRUD；`POST /orders/:id/accept`、`reject`、`confirm`、`cancel`、`close-short`；`GET /orders/:id/check`；`GET /orders/open-board?dueDate=`；`POST /orders/import`（批量下单） |
| pdf-imports | `POST /pdf-imports`（上传一个或多个 PDF → 解析 → 返回草稿，草稿类型为新订单 / 修订 / 重复）；`GET /pdf-imports`；`GET/PATCH /pdf-imports/:id`（编辑草稿）；`POST /pdf-imports/:id/submit`（新订单：生成订单；修订：更新现有订单）；`POST /pdf-imports/:id/discard`；`POST /pdf-imports/:id/ship-to`（用 PDF 地址新建收货地址） |
| pdf-templates | CRUD；`POST /pdf-templates/:id/test`（上传样本，返回逐字段抽取结果） |
| bols | `POST /bols/from-order/:orderId`（可选部分产品 / 箱数，拆单）；CRUD；`POST /bols/:id/split`（自动拆托）；`POST /bols/:id/override`（手工改值 + 原因）、`POST /bols/:id/reset-override`；`GET /bols/:id/lot-suggestions`；`POST /bols/:id/ship`（带 `acknowledgedWarnings`）；`POST /bols/:id/cancel`；`GET /bols/:id/pdf`；`POST /bols/:id/signed-copy` |
| returns | CRUD；`POST /returns/:id/post`；`POST /returns/:id/void`（F7） |
| reports | `GET /reports/fg-inventory`、`material-balance`、`material-reservations`、`pallets`、`production-summary`、`shipping-summary`、`returns-summary`、`loss-analysis`；每个支持 `?format=xlsx|pdf` |
| data-explorer | `GET /data/datasets`（可用数据集和列，按权限）；`POST /data/query`（列、筛选、排序、分组、分页）；`POST /data/export`（xlsx / csv）；`GET/POST/PATCH/DELETE /data/views`（F9） |
| calendar | `GET /calendar?from&to`（提货预约 + 生产单） |
| invoices | `POST /invoices/generate`（预览 + 冲突警告）；CRUD；`POST /invoices/:id/issue`、`void`、`email`、`mark-paid`；`GET /invoices/:id/pdf`；`GET /invoices/log` |
| stock-counts | CRUD；`POST /stock-counts/:id/start`；`POST /stock-counts/:id/scan`；`POST /stock-counts/:id/import`；`POST /stock-counts/:id/recount`；`POST /stock-counts/:id/approve` |
| imports | `GET /imports/templates/:type`；`POST /imports/template`（dry-run / commit）；`POST /imports/excel-sync`（支持 API Key）；`GET /imports/jobs`；`GET /imports/jobs/:id`；`GET/PATCH /imports/exceptions` |
| settings | `GET/PATCH /settings`；`GET/PATCH /module-modes`；`GET/POST /period-locks` |
| dashboard | `GET /dashboard/summary` |
| notifications | `GET /notifications/daily-drafts`；`PATCH /notifications/daily-drafts/:id`；`POST /notifications/daily-drafts/:id/send` |
| cms | `GET /public/cms/:page`（已发布内容）；`GET/PUT /cms/:page/blocks`（草稿）；`POST /cms/:page/publish`；`POST /cms/:page/rollback` |
| public | `POST /public/contact` |
| messages | `GET /contact-messages`；`PATCH /contact-messages/:id` |
| audit | `GET /audit-logs` |
| files | `POST /files`（上传到 COS）；`GET /files/:id`（带权限校验的下载） |
| backup | `GET /backups`（列表，superadmin）；`POST /backups/run`（手动触发） |
| health | `GET /health` |

- **列表接口统一参数**：`page, pageSize, sort, q, filters`。
- **错误格式**：`{ code, message, details[] }`。
- **业务警告**：`{ warnings: [{code, message, itemId, projected}] }` + HTTP 409；带 `confirmWarnings=true` 重新提交即可。

---

## 11. 前端路由与页面清单

### 11.1 公开

| 路由 | 页面 |
|---|---|
| `/` | 首页（Co-Packing 介绍，内容来自 CMS） |
| `/contact` | 联系我们 |
| `/privacy` | 隐私政策 |
| `/login`、`/login/mfa`、`/mfa/setup`、`/forgot-password`、`/reset-password`、`/change-password` | 认证 + MFA |
| `/403`、`/404` | 错误页 |

### 11.2 内部后台 `/admin`（superadmin / admin）

| 路由 | 页面 |
|---|---|
| `/admin` | 仪表盘 |
| `/admin/clients/:id/overview` | 客户视图（F23；顶部“客户切换”下拉框对所有页面生效） |
| `/admin/orders`、`/admin/orders/new`、`/admin/orders/:id` | 订单（含成品 / 原料检查） |
| `/admin/open-orders` | Open Orders 看板 |
| `/admin/orders/pdf-import`、`/admin/orders/pdf-import/:id` | PDF 订单导入（上传、左右对照核对、提交）、导入记录 |
| `/admin/master/pdf-templates`、`/admin/master/pdf-templates/:id` | 客户 PDF 模板维护 + 测试 |
| `/admin/bols`、`/admin/bols/:id` | BOL 列表 / 编辑（拆单、手工改值）/ 打印 |
| `/admin/returns`、`/admin/returns/new`、`/admin/returns/:id` | 退货（F7） |
| `/admin/production`、`/admin/production/new`、`/admin/production/:id` | 生产 |
| `/admin/planning` | 生产计划（按配方计算原料需求、预估占用、缺口，F3 / F5） |
| `/admin/inventory/transactions`、`/admin/inventory/balances`、`/admin/inventory/materials` | 库存；原料管理（实际 / 预估占用 / 预估可用，F4） |
| `/admin/inventory/receiving`、`/sample`、`/adjustment`、`/open-stock` | 库存表单 |
| `/admin/stock-counts`、`/admin/stock-counts/:id`、`/admin/stock-counts/:id/scan` | 盘点 |
| `/admin/reports/*` | 各报表 |
| `/admin/data`、`/admin/data/:dataset` | 数据中心（筛选、展示、下载、保存视图，F9） |
| `/admin/invoices`、`/admin/invoices/generate`、`/admin/invoices/:id`、`/admin/invoices/log` | 发票 |
| `/admin/calendar` | 提货 / 生产日历 |
| `/admin/daily-emails` | 每日邮件草稿（确认后发送） |
| `/admin/master/clients`、`ship-to`、`carriers`、`items`、`prices`、`recipes`、`recipes/:id`、`products/new` | 主数据；配方管理 + 新产品向导（F3） |
| `/admin/data-sync`、`/admin/data-sync/:jobId`、`/admin/data-sync/exceptions` | Excel 同步 |
| `/admin/imports` | 模板导入 |
| `/admin/users`、`/admin/users/:id/permissions`、`/admin/permission-templates` | 用户（含重置密码 / MFA）；权限配置和模板（superadmin，F2） |
| `/admin/website`、`/admin/messages` | 公开首页内容编辑（CMS）、联系表单留言 |
| `/admin/settings`、`/admin/settings/modules`、`/admin/settings/period-locks`、`/admin/audit`、`/admin/backups` | 系统（superadmin） |
| `/admin/profile` | 个人资料（改密码、重新生成恢复码） |

### 11.3 客户门户 `/portal`（代工客户；每个页面是否显示由该用户的权限决定）

| 路由 | 页面 |
|---|---|
| `/portal` | 仪表盘 |
| `/portal/orders/new` | PO 式下单（含批量下单） |
| `/portal/orders`、`/portal/orders/:id` | 我的订单（含退货记录） |
| `/portal/bols` | BOL（下载 PDF） |
| `/portal/inventory` | 成品库存 |
| `/portal/materials` | 寄存原料（按权限，可含预估占用） |
| `/portal/production` | 生产记录（按权限） |
| `/portal/calendar` | 提货日历 |
| `/portal/reports`、`/portal/data` | 报表；数据中心（本客户数据，按权限） |
| `/portal/invoices` | 发票 |
| `/portal/profile` | 个人资料 |

---

## 12. 非功能需求

| 类别 | 要求 |
|---|---|
| 性能 | 列表接口 p95 < 500 ms（10 万条流水规模）；报表用聚合管道 + 索引，必要时对余额做物化；每日 Excel 同步（3 个工作簿，约 2–3 万行）< 3 分钟。规模：内部 < 20 人、客户 < 50 人同时在线 |
| 并发 / 一致性 | 库存相关写入全部用 Mongo 事务；编号用原子计数器；乐观锁（`__v`）防止同时编辑覆盖 |
| 安全 | HTTPS（Let's Encrypt / 腾讯云证书）；helmet；CORS 白名单；登录限流；argon2；**全员 TOTP MFA**；JWT 短期有效；refresh token 轮换；文件下载鉴权；上传类型和大小限制（Excel ≤ 20 MB）；输入过滤（防 NoSQL 注入）；密钥放在服务器环境变量（不入库、不进 Git）；Atlas 只允许腾讯云服务器 IP 访问 |
| 数据隔离 | 所有 client 请求经过 ClientScopeInterceptor；有越权访问的自动化测试 |
| 审计 | 所有写操作和安全事件记审计日志，保留 2 年 |
| 备份 | **已确认长期使用 Atlas 免费集群（M0）**（N1）。M0 没有自动备份，由后端每晚 `mongodump` 导出到腾讯云 COS（保留 30 天），实际 **RPO 24 小时**；恢复流程写入运维手册，RTO 目标 4 小时。M0 容量上限 512 MB：仪表盘显示用量，达到 70% 时邮件提醒 superadmin |
| 数据驻留 | 服务器：腾讯云多伦多；数据库：Atlas 免费集群可选的区域中离多伦多最近的（如免费集群不支持加拿大区域，则用美国东部）；COS：多伦多 |
| 可用性 | 工作时间可用；部署零停机（Docker 滚动重启） |
| 浏览器 | Chrome、Edge、Safari 最新两个版本；后台以桌面为主，盘点扫码页和客户门户支持手机 |
| 国际化 | 界面只启用英文；日期、数字、货币格式按 en-CA；时区统一为 America/Toronto |
| 可访问性 | 表单 label、键盘操作（扫码枪场景尤其重要） |
| 可观测性 | 结构化日志、Sentry 免费版错误告警、健康检查、腾讯云监控告警（CPU / 内存 / 磁盘） |

---

## 13. 测试策略

| 层级 | 内容 | 工具 |
|---|---|---|
| 单元测试 | 第 9 节所有计算规则，用 Excel 真实数据做断言（如 Mango 配方 Brix 13.71、密度 1.0556；BOL 45 箱算出 1 托、1,325 lbs） | Jest / Vitest |
| 服务测试 | 过账事务（生产、发货、盘点审批）、冲销、负库存警告、编号并发、数据隔离、MFA 登录流程 | Jest + mongodb-memory-server（副本集模式） |
| 接口测试 | 权限矩阵（每个角色 × 每个接口）、DTO 校验 | supertest |
| 导入测试 | 用真实的 3 个 xlsm 文件跑每日同步：幂等（导入两次结果相同）、修改行触发冲销、对账结果与 Excel 的 Inventory Balance 一致 | Jest |
| E2E | 登录 → 下单 → 接单 → 生成 BOL → 发货 → 库存变化 → 开发票；扫码盘点 | Playwright |
| 验收（UAT） | Rubicon 员工按第 16 节的验收标准在 staging 环境测试 | 手工 + 检查清单 |

---

## 14. 环境、部署与运维

### 14.1 已完成：公开前端上线

- **服务器**：腾讯云多伦多独立服务器已配置，已托管静态首页。
- **域名与 HTTPS**（Q-WEB-5）：[rubiconexotic.live](https://rubiconexotic.live/) 已配置 DNS 和 HTTPS，`www.rubiconexotic.live` 跳转到主域名。
- **前端 CI/CD**：GitHub Actions 的 [deploy.yml](../.github/workflows/deploy.yml) 在每次推送到 `main` 时构建并发布静态文件到生产环境，也支持手动触发。部署后验证首页 HTTPS、前端路由回退和 `www` 跳转。仅修改文档的推送也会触发部署。

### 14.2 待实施：管理系统环境与部署

- **环境**：`local`（Docker Compose 启动 MongoDB 副本集）、`staging`（测试）、`production`（目前仅公开前端可用）。
- **后端托管方案**（Q-OPS-1，已确认）：
  - **腾讯云多伦多**：1 台**独立**云服务器（与公司现有网站服务器无关，N4；建议起步 2 核 4 GB，Ubuntu）运行 Docker Compose：
    - `nginx`：沿用现有 HTTPS 和前端静态托管，待增加 API 反向代理；
    - `api`：NestJS 容器；
    - `staging` 环境可以先放在同一台服务器的另一组容器里（不同端口和数据库）。
  - **腾讯云 COS**（多伦多）：上传的 Excel、生成的 PDF、附件、CMS 图片、数据库备份。
  - **MongoDB Atlas 免费集群（M0）**，长期使用（N1）；staging 和 production 各用一个免费集群（Atlas 每个项目只能有一个 M0）。网络访问白名单只放腾讯云服务器的公网 IP。
- **访问地址与证书**：公开首页沿用现有主域名。系统与 API 是否使用 `portal.rubiconexotic.live`、`api.rubiconexotic.live`，或复用主域名下的路由和 `/api`，在阶段 1 联调前确定；同时检查证书续期和所需的子域名覆盖。网站 HTTPS 不等于 SendGrid 发信域名已验证，后者仍待配置（L16）。
- **CI/CD 待办**：给前端 PR 增加 lint、test、build 检查；后端单独配置 GitHub Actions（Q-OPS-5），PR 时跑 lint、test、build，合并到后端 `main` 后构建 Docker 镜像、推送腾讯云容器镜像服务（TCR）并通过 SSH 部署 staging，打 tag 后部署后端 production。前端生产发布沿用第 14.1 节的实际流程。
- **环境变量**：`MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, MFA_ENC_KEY, MAIL_PROVIDER, MAIL_API_KEY, MAIL_FROM, COS_SECRET_ID, COS_SECRET_KEY, COS_BUCKET, COS_REGION, APP_URL, CORS_ORIGINS, SYNC_API_KEY_SALT, SENTRY_DSN`。
- **种子数据**：创建 superadmin 的命令（`npm run seed:superadmin -- --email ...`，首次登录绑定 MFA）、默认设置、测试数据（用生产工作簿的写法生成 dummy 主数据）。
- **备份**：后端定时任务每晚 02:00 `mongodump` → 压缩 → 上传 COS（保留 30 天）；每月做一次恢复演练。
- **同步小工具**：独立的 Node 脚本（打包成单个可执行文件），配置文件里写 3 个 Excel 的路径、API 地址、API Key，由 Windows 计划任务调用，日志写到本地。

---

## 15. 上线策略：并行期 + 每日 Excel 同步

### 15.1 阶段 A：主数据导入（一次性）

- 用第 18 节模板导入客户、地址、承运商、物料、价格、配方、账号。**开发期先用生产工作簿的写法生成测试数据**（标记为 `dataStatus = dummy`），你提供正式清单后再更新（见第 20 节）。
- 建立名称别名表（两个工作簿的产品名写法不同）和承运商别名表。

### 15.2 阶段 B：并行期（Excel 继续录入，系统每天导入）

**同步的工作簿（3 个）**：
1. `SunberryBOL_*.xlsm`（1L 订单 / BOL）
2. `Sunberry_Production_Records_*.xlsm`（1L 流水 / 生产 / 发票）
3. `Sunberry_Organic_Production_Records_*.xlsm`（Organic 200ml，Q-GEN-1）——**已确认与 1L 生产工作簿的格式和验证完全相同，只是产品不同**。直接复用 1L 生产工作簿的同步映射，用 `sourceWorkbook = organic200ml` 区分来源；物料按 Items 主数据匹配（200ml 产品清单见 L3）。

**上传方式**：文件在公司内网盘，云端访问不到。
1. **网页上传**：admin 在“数据同步”页面拖入文件。
2. **同步小工具**（推荐）：放在操作员的电脑上，**每天 16:30** 定时上传（N2：同步完成后自动生成每日邮件草稿）。这台电脑需要能访问 `F:\CommonFiles\...` 和互联网。
3. **换文件**（Q-SYNC-7）：Excel 定期另存新文件时，在系统里登记新文件路径；按行哈希去重，不会重复导入。

**导入映射**：

| Excel 来源 | 系统目标 | 去重键 | 处理 |
|---|---|---|---|
**同步开始日与期初**（N6：不导入历史；N11：期初手工录入）：
- 选定一个**同步开始日**（T0）。系统只导入 T0 及之后发生的数据；T0 之前的数据一律不自动导入。
- **期初余额由 admin 手工录入**：在 T0 前，admin 通过“期初库存”表单逐条录入，或填 18.8 的 OpeningBalances 模板后上传（仍是人工准备的数据，不是从 Excel 自动读取），按 物料 + 批号 录入截至 T0 前一天的余额，生成 OPEN_STOCK 流水。
- **未完成订单由 admin 手工录入**：T0 时还没发货的订单和对应 BOL，由 admin 在系统里补录（Customer PO 必须和 Excel 一致）。之后 Excel 里这些订单的状态变化（如发货），每日同步会按 Customer PO 自动更新到系统里的同一张订单。
- 系统提供一个“**期初设置**”阶段：在 T0 之前，流水和订单模块临时允许 admin 录入期初数据；admin 点击“开始同步”后锁定期初，进入并行期。
- 期初录入完成后，系统先跑一次对账（系统余额 vs Excel 当天的 Inventory Balance / Material Balance），差异为 0 再开始每日同步。

**导入映射**（T0 之后）：

| Excel 来源 | 系统目标 | 去重键 | 处理 |
|---|---|---|---|
| 生产工作簿（1L + Organic）`MatRec` 中日期 ≥ T0 的行 | `inventoryTransactions`（source=excel，记录 sourceWorkbook） | 行哈希 = 工作簿 + 日期 + 类型 + 物料 + 批号 + PO + Qty1 + 备注 + 同内容出现序号 | 新行插入；上次有、这次没有 → 冲销；内容改了 → 冲销 + 新增；全部记差异日志（Q-SYNC-6：允许修改，但请尽量只追加）。日期 < T0 的行被修改时只记入异常队列，不改期初 |
| `MatRec` 中的 Production 行 + 紧随其后的 Issue 行 | `productionRuns`（source=excel，只读） | 日期 + 成品 + 批号 | 按 VBA 写入顺序（Production 后接 Issue）重建生产单，**用于报表和系统开票** |
| BOL 工作簿 OVERVIEW 中 T0 之后新建的订单，以及 admin 已手工录入的未完成订单 | `orders` | clientId + customerPO | upsert；Completed? YES → shipped，CANCELLED → cancelled，否则 open / confirmed；T0 之前创建、但系统里没有录入的订单进入异常队列提醒 admin |
| BOL 工作簿 `BOL_<PO>`（对应上面的订单） | `bols` | customerPO | upsert 表头、明细、N1 状态 |
| 主数据页 | items / shipTo | 名称 / 编码 | 新增项进入“待确认”，admin 确认后入库 |

（`Invoices ->` 发票日志不再导入：发票从并行期第一天起就在系统里开，N10。）

**数据清洗**：
- 手写公式取 XML 中缓存的计算结果值。
- 名称按别名归一化。
- `#REF!`、找不到编码、日期非法的行进入异常队列，admin 处理后重新导入。

**对账**（每次导入后自动执行）：
- 成品：系统余额 vs Excel `Inventory Balance`（Total 列）。
- 原料：系统余额 vs Excel `Material Balance`（Total 列）。
- 订单：系统 open 订单 vs Excel `Open_Orders`。
- 结果显示在导入报告和仪表盘，有差异时邮件通知 admin；**有差异时生成发票会弹出警告**（见 6.12.1）。

**模块模式**：
- 并行期内，流水、生产、订单、BOL 处于 Excel 模式，在系统里只读（不能新建），避免两边数据冲突。
- **发票模块从第一天起就是系统模式**（N10）：Excel 停止开票，admin 用系统按导入的生产和领料数据正式开票、发邮件。
- 报表、仪表盘、日历、客户门户照常使用。

**客户可见**（Q-SYNC-2）：对账连续一致后再开放客户门户。

### 15.3 阶段 C：切换

- 在 “模块切换” 页面按模块从 excel 切到 system。顺序（Q-SYNC-3，发票已提前）：BOL / 订单 → 收货 / 出货 → 生产。
- 切换后该模块停止导入；切换当天导入最后一次做最终对账。
- 系统提供“导出为旧版 Excel 格式”，作为过渡期备份。
- 切换条件（Q-SYNC-4）：**连续 10 个工作日**对账差异为 0。
- 切换日待定（Q-SYNC-8），上线前确定。

### 15.4 历史数据

- 已确认（N6 + N11，替代 v5 初稿中 Q-SYNC-5 的“全部导入”）：**不导入历史明细**，期初余额和未完成订单由 admin 手工录入。系统只有 T0 起的数据 + 手工期初。
- 影响：T0 之前的订单、BOL、生产记录、发票在系统里查不到，需要时仍查原 Excel（存档）；报表的趋势图从 T0 开始。

---

## 16. 实施阶段与验收标准

**下一步：阶段 1。** 先搭建 NestJS 后端、部署 staging 健康检查并接入 Atlas，再联调登录、MFA 和权限；保持已上线的静态首页可访问。

| 阶段 | 内容 | 交付物 | 验收标准 |
|---|---|---|---|
| **0 准备 ✅** | Excel 逻辑解析；腾讯云服务器、域名、HTTPS 和前端生产 CI/CD；静态首页上线 | `excel-logic-spec.md`、[静态首页](https://rubiconexotic.live/) | 已完成；公开首页可通过 HTTPS 访问，部署流水线验证前端路由与 `www` 跳转 |
| **1 基础** | 后端脚手架（NestJS、配置、日志、Swagger、健康检查、CI、Docker）；前端基础（Element Plus、i18n 英文、三套布局、axios、路由守卫）；认证 + **全员 MFA**、用户管理、**按用户配置权限（模块 无 / 查看 / 编辑、导出、客户范围、模板，F2）**、种子 superadmin；在现有静态首页上接入 CMS 和联系表单；配置 SendGrid 发信域名；腾讯云 staging 环境 + Atlas + COS + 每晚备份 | 可登录的空壳系统 + 可编辑的公开首页 | 三种角色登录（含 Microsoft Authenticator 绑定）后进入各自布局；越权访问返回 403 / 404；**superadmin 修改某用户权限后，该用户下一次请求立即按新权限生效**；admin 设了客户范围后看不到范围外客户；忘记密码邮件可用；首页内容可在后台编辑并发布；备份文件出现在 COS |
| **2 主数据 + 同步** | 客户、地址、承运商、物料、价格、配方 CRUD；导入模板 + dummy 数据；**每日 Excel 同步（3 个工作簿，Organic 复用 1L 生产映射）**（期初设置阶段 + 手工期初表单 / 模板、同步开始日 T0、上传页 + 同步小工具 + 导入报告 + 异常队列 + 对账） | 主数据管理；数据同步页面 | 导入两次结果一致（幂等）；手工期初录入后与 Excel 对账为 0；之后每日对账差异为 0 |
| **3 库存** | 流水与余额（事务）、收货 / 期初 / 调整 / 样品 / 报废表单、冲销、负库存警告、月结锁账、流水和余额查询、原料管理页（实际库存部分） | 库存模块 | 并发写入时余额正确；冲销后余额恢复；负库存弹出警告；锁账月份不能录入 |
| **4 生产 + 配方 + 计划** | 生产单向导（计算预览、过账、作废、附件）、批号生成、空白 QC 批次单 PDF；**配方管理 + 新产品向导 + 复制 / 版本对比**（F3）；配方计算（每批损耗默认 400 L）与成本；**生产计划页**（F3）；**原料预估占用**（F5） | 生产 / 配方 / 计划模块 | 用 Excel 历史生产记录回放：批次、损耗、建议用量与 Excel 一致；新建一个测试产品 + 配方后，可以直接用于生产单和计划；有未发订单时预估占用正确，生产过账后占用自动减少、实际库存按领料扣减，两者不重复 |
| **5 订单 + BOL + 退货** | 订单（admin）、Open Orders 看板、代工客户门户下单（含批量下单）、**新订单成品 / 原料检查**（F6）、**PDF 订单导入（模板维护 + 解析 + 自动匹配 + 对照核对提交；行数不固定；修订时提醒 admin）**、接单 / 确认流程、BOL（拆托、FIFO 批号建议、**拆单、手工改值 + 原因、警告确认**（F8）、PDF、发货过账、签字版上传、按实发关闭）、**退货**（F7）、通知邮件 | 订单到出货全流程 | 用 3 张真实 BOL 对比：托数、毛重、PDF 版式一致；发货后库存正确扣减；**用样本 PDF（12-9506 / ME10150724-01）导入**：表单字段全部读对，Passion 750 + Dragon 750 自动匹配，DeliverBy 补全为次年 1/4，Pro Forma 核对通过；再导入一份修订版，确认能正确显示差异、提醒 admin 并更新订单；一张订单拆 2 张 BOL 发完；手改托数后发货不报错；退货入库 / 报废后库存正确 |
| **6 报表 + 仪表盘 + 数据中心** | 第 6.10 节全部报表；**数据中心**（F9）；仪表盘；**客户视图 + 客户切换**（F23）；提货 / 生产日历；每日出货 / 生产邮件草稿 | 报表中心、数据中心 | 各报表数字与 Excel 对应页面一致；数据中心任意筛选后导出的行数和页面一致；客户视图数字与各模块一致 |
| **7 发票** | 代工费 / 原料费发票、开票前同步和对账检查、PDF、邮件、发票日志、付款状态标记 | 发票模块（**并行期第一天就正式使用**） | 在 staging 用最近 4 周 Excel 数据（仅测试用）生成发票，金额与 Excel 发票一致（误差 ≤ 0.01）后才上线 |
| **8 盘点** | 盘点单（明盘）、扫码枪 / 摄像头 / 导入、差异审核、审批生成调整 | 盘点模块 | 用真实扫码枪和手机、真实条码测试；审批后余额等于实盘数 |
| ~~**9 buyer 门户**~~ | **已移除**（F1：没有下单客户） | — | — |
| **10 上线** | 管理系统生产部署，复核 HTTPS 和邮件发送，完成 staging UAT、确定 T0 并开始并行期、按模块切换、培训、中英文图文操作手册 | 管理系统上线 | 满足 15.3 的切换条件 |

---

## 17. 风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| Excel 数据质量（手写公式、名称不一致、`#REF!`） | 导入失败或余额对不上 | 别名表 + 异常队列 + 每日对账；对账规则先在 staging 跑通 |
| 并行期 Excel 修改历史行 | 重复数据或冲销混乱 | 行哈希 + 差异日志；Excel 端尽量只追加不修改（需要与操作员约定） |
| 配方计算与 Excel 有细微差异（浮点、取整） | 生产单建议值不同 | 单元测试用 Excel 真实值；取整规则严格按 VBA 实现 |
| 客户数据越权 | 严重安全问题 | 拦截器强制作用域 + 自动化越权测试 + 审计 |
| 内网文件无法被云端访问 | 无法每日同步 | 同步小工具主动上传；网页上传作为备用 |
| 待确认问题悬而未决 | 返工 | 按默认方案开发，涉及的点做成可配置；在对应阶段开始前确认 |
| 扫码硬件 / 条码不统一 | 盘点体验差 | 第 8 阶段前拿实物条码测试，支持多种码制 + 手工输入兜底 |
| Atlas 免费集群没有自动备份、容量 512 MB、共享资源性能受限（已确认长期使用） | 最多丢失 1 天数据；数据量增长后容量不够或变慢 | 每晚 mongodump 到 COS 并每月演练恢复；仪表盘监控容量，70% 时提醒；不导入历史可减少数据量；必要时再升级 |
| 并行期用系统正式开票，但数据来自 Excel 同步 | 同步晚到或有异常时发票金额错误 | 开票前检查最后同步时间、异常队列和对账结果；发错可作废重开 |
| 不导入历史，期初手工录入 | T0 之前的数据查不到；手工期初录错会导致每日对账持续有差异 | 原 Excel 存档备查；期初录入后先对账为 0 才开始同步；期初模板可批量上传，减少手工错误 |
| 全员强制 MFA，客户首次登录有门槛 | 客户抱怨、联系 admin 重置 | 首次登录引导页 + 图文说明；恢复码；admin 可重置 MFA |
| 正式主数据清单晚到 | 测试数据与实际不符 | 测试数据标记 `dummy`；提供批量更新导入；导入时比对差异 |

---

## 18. 需要你提供的数据（导入模板）

我会生成 `client_onboarding.xlsx`，每类数据一个 sheet，第一行为表头，第二行为示例。**开发期先用生产工作簿的写法生成测试数据**；你提供正式清单时用这个模板，新客户也按同样格式填写。标 * 为必填。

### 18.1 Clients

| 列 | 说明 | 示例 |
|---|---|---|
| code* | 客户简码 | `SB` |
| name* | 全称 | `Sunberry Limited, LLC` |
| clientType* | 固定 `copack`（F1） | `copack` |
| billingAddress* | 账单地址 | `P.O.Box 426, Brighton MI 48116` |
| currency* | `CAD` / `USD` | `CAD` |
| contactName / contactEmail / contactPhone | 主联系人 | `Sree Sridharan` / … / `+1 248 982 2476` |
| copackFee | 默认代工费 / 箱 | `2.70` |
| rmMarkupPct | 原料加价 % | `10` |
| invoiceDays / dueDays | 开票、到期天数 | `3` / `30` |
| taxRegNo / taxRate | 税号、税率（默认不收税） | 空 / `0` |
| invoiceEmailTo / invoiceEmailCc | 发票收件人（`;` 分隔） | `Deepu@…` / `william@…; …` |
| dailyEmailTo / dailyEmailCc | 每日邮件收件人 | |
| bolPrefix / lpoPrefix | 编号前缀 | `RUB-SB` / `RP` |
| bolHeaderLine1–3 | BOL 抬头 | `Sunberry Limited, LLC` / `C/O Rubicon Food Products` / `Address: 1-180 Brodie Drive…` |
| portalShowMaterials / portalShowProduction / portalShowSpecs | 门户可见开关 | `Y` / `Y` / `N` |

### 18.2 ShipTo

clientCode*、locationNo、name*、fullAddress*、city*、state*、postalCode、country*、shortLocation*、contact、receivingHours、appointmentUrl、notes

### 18.3 Items

clientCode（Rubicon 自有 / 共用物料留空）、itemCode（原 Sage Code）*、name*、aliases（`;` 分隔）、type*（FG / RM / PKG）、category*、suppliedBy*（client / rubicon）、productLine（`1L` / `Organic 200ml`）、unit*（Case / Kg / Piece）、packUnit（Drum / Pail）、packSizeKg、unitsPerPallet、rollSize；成品另填：size*、unitsPerCase*、casesPerPallet*、caseWeightLb*、gtin14、unitUpc、clientSku、fce、sid、shortName*、language

### 18.4 Prices

clientCode、itemCode*、priceType*（copack / rm_standard）、price*、currency*、effectiveFrom*、effectiveTo、label

### 18.5 Recipes（一行一个组成项）

fgItemCode*、version*、batchSizeKg*、lossLitersPerBatch（默认 400）、componentItemCode*、role*、percent / kgPerBatch、brix、acidity、countsAsJuice（Y / N）、fruitType、unitPrice、brixMin、brixMax、acidMin、acidMax、vitC、pH

### 18.6 Carriers

name*、aliases、contactName、phone、email

### 18.7 Users

email*、name*、role*（admin / client）、clientCode（client 必填）、permissionTemplate（默认按角色）、clientScope（admin：`ALL` 或客户简码，`;` 分隔）、phone

### 18.8 OpeningBalances（T0 期初库存，由 admin 手工准备后上传，或在表单里逐条录入）

clientCode、itemCode*、lotCode、qty*、unit*、asOfDate*

**导入流程**：下载模板 → 填写 → 上传 → 系统逐行校验（必填、编码存在、格式、重复、引用完整性）→ 校验报告（可下载错误行）→ 确认后写入 → 审计记录。

---

## 19. 已确认的问题（答案汇总）

> 以下是你在 v4 第 19 节填写的答案，已全部落实到上面各节。

### A. 角色与权限
| 编号 | 决定 |
|---|---|
| Q-ROLE-1 | ~~所有 admin 权限相同~~ → **F2：superadmin 按用户配置 admin 和客户的权限** |
| Q-ROLE-2 | 客户不能维护收货地址，只能选；新地址由 admin 添加 |
| Q-ROLE-3 | 客户默认看不到配方 / 规格（默认权限关，superadmin 可按用户开放，F2） |
| Q-ROLE-4 | 下单时显示 Free Stock |
| Q-ROLE-5 | 代工客户能看寄存原料余额和生产记录（默认权限开，superadmin 可按用户关闭，F2） |
| Q-ROLE-6 | 一个客户可有多个账号，由 admin 创建，不设客户主账号 |

### B. 公开首页
| 编号 | 决定 |
|---|---|
| Q-WEB-1 | 不做品牌官网，只做 Co-Packing 介绍 + 登录入口 |
| Q-WEB-2 | 内容存数据库，后台可编辑（CMS） |
| Q-WEB-3 | 不做 Where to Buy |
| Q-WEB-4 | 素材由你提供，没有的先用占位图 |
| Q-WEB-5 | 公开域名 [rubiconexotic.live](https://rubiconexotic.live/) 已配置并启用 HTTPS；系统与 API 的访问地址在阶段 1 联调前确定（第 14 节） |
| Q-WEB-6 | 需要基础版隐私政策和 Cookie 提示 |

### C. 主数据
| 编号 | 决定 |
|---|---|
| Q-DATA-1 | GTIN 疑似错误先标记；**F10：客户会提供所有产品的固定清单** |
| Q-DATA-2 | 先用生产工作簿的产品名做 dummy data；**F13：正式名称统一用 “100% Mango Juice” 写法** |
| Q-DATA-3 | 规格按产品配置，默认值来自 Excel，先做 dummy data |
| Q-DATA-4 | ~~Rubicon 自有产品清单由你提供~~ → **F1 已移除** |
| Q-DATA-5 | 目前只有一个仓库，有变化时提醒 |

### D. 库存
| 编号 | 决定 |
|---|---|
| Q-INVT-1 | 允许补录；不允许未来日期；提供月结锁账（默认关闭） |
| Q-INVT-2 | 收货：送货单号 + 附件，可选 |
| Q-INVT-3 | 样品记录接收方，不收费 |
| Q-INVT-4 | 盘点调整需审批；手工调整直接过账但必须填原因 |
| Q-INVT-5 | 负库存由操作人确认；当天汇总进仪表盘 |

### E. 生产
| 编号 | 决定 |
|---|---|
| Q-PRD-1 | 允许一天多单；班次、产线可选 |
| Q-PRD-2 | admin 次日录入，支持补录 |
| Q-PRD-3 | 损耗警告阈值 5% |
| Q-PRD-4 | 每批损耗由 admin 在配方里填写；生产和原料计划统一使用；**F11：所有产品默认统一 400 L** |
| Q-PRD-5 | 成本常量由系统维护，汇率手动维护 |
| Q-PRD-6 | 第一期只打印空白 QC 批次单 |
| Q-PRD-7 | 支持上传 Production transfer sheet 附件 |

### F. 订单
| 编号 | 决定 |
|---|---|
| Q-ORD-1 | 客户订单号必填，不校验格式 |
| Q-ORD-2 | 客户下单需 Rubicon 审核 |
| Q-ORD-3 | 接单前客户可改可撤销；接单后联系 admin |
| Q-ORD-4 | 一张订单可分多张 BOL 发货；**F8：拆单时 admin 介入确认，可手工改值，系统只警告不报错** |
| Q-ORD-5 | 提货预约由 admin 录入，支持日期 + 时间段文本 |
| Q-ORD-6 | Customer PO 取消字符限制，只要求非空且不重复 |
| Q-ORD-7 | 需要批量下单 |
| Q-ORD-8 | Open Orders 截止日默认今天 + 2 个自然日，可调 |
| Q-ORD-9 | 非整托只提示，不限制 |

### G. BOL
| 编号 | 决定 |
|---|---|
| Q-BOL-1 | 托盘数保留 Excel 写法 |
| Q-BOL-2 | 系统按先进先出建议批号，人工可改 |
| Q-BOL-3 | 纸质签字后扫描上传 |
| Q-BOL-4 | BOL 抬头按客户配置 |
| Q-BOL-5 | 托盘号可选；日期默认批号生产日期 |
| Q-BOL-6 | 发货后自动邮件客户并附 BOL PDF |
| Q-BOL-7 | 第一期不打印箱唛 / 托盘标签 |

### H. 发票
| 编号 | 决定 |
|---|---|
| Q-INV-1 | 每周由 admin 手动生成，系统提醒 |
| Q-INV-2 | 代工费按客户 + 产品配置，带生效日期 |
| Q-INV-3 | **6 周仓储移除，第一期不做** |
| Q-INV-4 | 默认 CAD、不收税，按客户配置 |
| Q-INV-5 | 作废重开；已开票的生产单锁定 |
| Q-INV-6 | 不需要第二人审核 |
| Q-INV-7 | 只记录付款状态，不做应收账款 |
| Q-INV-8 | 原料标准价由财务每季度维护 |

### I. 盘点
| 编号 | 决定 |
|---|---|
| Q-CNT-1 | 粒度：物料 + 批号 |
| Q-CNT-2 | **一律明盘** |
| Q-CNT-3 | 第一期不打印 SSCC 标签 |
| Q-CNT-4 | 出货扫码核对为可选功能 |
| Q-CNT-5 | 条码实物照片 / 样本由你提供 |
| Q-CNT-6 | 扫码枪 + 手机都支持，需要在线 |
| Q-CNT-7 | 每日抽盘和每月全盘都支持 |
| Q-CNT-8 | 盘点期间不冻结出入库，按日期截点计算 |

### J. 买家客户（**F1：已整体移除，没有下单客户**）
| 编号 | 决定 |
|---|---|
| Q-BUY-1 ~ Q-BUY-6 | ~~buyer 名单、专属价格表、自有产品库存、销售发票、在线支付、产品图~~ → 全部不做 |

### K. 同步与上线
| 编号 | 决定 |
|---|---|
| Q-SYNC-1 | 同步工具放在操作员电脑；时间改为 16:30（N2） |
| Q-SYNC-2 | 对账连续一致后再开放客户门户 |
| Q-SYNC-3 | 切换顺序：BOL / 订单 → 收货 / 出货 → 生产（发票已提前到第一天，N10） |
| Q-SYNC-4 | 连续 10 个工作日对账为 0 才切换 |
| Q-SYNC-5 | ~~当前工作簿全部导入~~ → 被 N6 取代：**不导入历史** |
| Q-SYNC-6 | 允许修改历史行，但尽量只追加 |
| Q-SYNC-7 | 换文件时在系统登记新路径，按行哈希去重 |
| Q-SYNC-8 | 切换日待定 |

### L. 集成与通知
| 编号 | 决定 |
|---|---|
| Q-INT-1 | 不对接 Sage，数据只在本系统；不导入历史（N6） |
| Q-INT-2 | ~~Microsoft 365~~ → 改用 **SendGrid**（N3、N12） |
| Q-INT-3 | 提供提货 / 生产日历视图 |
| Q-NOT-1 | 同步完成后生成每日邮件草稿，admin 确认后发送（N2） |
| Q-NOT-2 | 第一期不做站内通知 |

### M. 安全与运维
| 编号 | 决定 |
|---|---|
| Q-SEC-1 | 密码至少 10 位，含字母和数字，不过期，不能与最近 3 次相同 |
| Q-SEC-2 | **所有用户强制 MFA，Microsoft Authenticator（TOTP）**；允许信任设备 30 天（N5） |
| Q-SEC-3 | 空闲 8 小时超时，最长 7 天 |
| Q-SEC-4 | 审计日志保留 2 年 |
| Q-OPS-1 | **服务器腾讯云多伦多（独立服务器），数据库 MongoDB Atlas** |
| Q-OPS-2 | ~~RPO 1 小时~~ → **长期用免费集群，每晚备份，RPO 24 小时**（N1）；RTO 4 小时 |
| Q-OPS-3 | 数据优先放加拿大 |
| Q-OPS-4 | Sentry 免费版 |
| Q-OPS-5 | GitHub，前后端两个仓库 |

### N. 其它
| 编号 | 决定 |
|---|---|
| Q-GEN-1 | **Organic 200ml 纳入，并参与每日 Excel 同步**；工作簿格式和验证与 1L 相同，只需提供 200ml 产品清单（L3） |
| Q-GEN-2 | 先只做 Sunberry；新客户用模板导入 |
| Q-GEN-3 | 界面只做英文 |
| Q-GEN-4 | BOL 用 lb，库存用 kg |
| Q-GEN-5 | 内部 < 20 人，客户 < 50 人 |
| Q-GEN-6 | 提供中英文图文操作手册 |

---

## 20. 待你提供的清单（按阶段提醒）

> 开发不会被这些阻塞：在你提供之前，一律用生产工作簿的写法生成测试数据（`dataStatus = dummy`）。每个阶段开始前我会提醒你对应的项目。

| # | 内容 | 对应问题 | 什么时候提醒 | 格式 |
|---|---|---|---|---|
| L1 | 初始 superadmin 名单（**至少 2 人**，用于 MFA 互相重置） | Q-SEC-2 | 阶段 1 开始前 | 姓名 + 邮箱 |
| L2 | Logo、品牌色、首页图片和文案 | Q-WEB-4 | 阶段 1 | 图片文件 + 文字 |
| L3 | **Organic 200ml 产品清单**（产品名、Item Code、每箱盒数、每托箱数、每箱重量、GTIN、FCE / SID，以及 200ml 专用的原料和包材） | Q-GEN-1 | 阶段 2 开始前 | 模板 18.3 Items（productLine = `Organic 200ml`） |
| L4 | **所有产品的固定清单**（客户已答应提供，F10）：正式名称（“100% Mango Juice” 写法）、每箱盒数、每托箱数、每箱重量、GTIN（含 Pineapple / Cranberry 核对） | Q-DATA-1/2/3、F10、F13 | 阶段 2 开始前 | 模板 18.3 Items |
| L21 | **物料编码清单**（客户已答应提供，F17），含目前没有编码的 “Oragnic Liquid Sugar” | F17 | 阶段 2 开始前 | 模板 18.3 Items 的 itemCode 列 |
| L22 | **各角色的权限设置**：内部有哪些岗位（如仓库、生产、财务），各自能看 / 改哪些模块；哪些 admin 只负责部分客户；客户用户默认能看哪些页面 | F2 | 阶段 1 开始前（可以先用默认模板，上线前再调） | 按 5.2 表格勾选 |
| L7 | 客户发票 / 每日邮件收件人 | Q-INT-2 | 阶段 6 开始前 | 模板 18.1 |
| L16 | 发信域名的 DNS 管理权限（做 SendGrid 域名验证：SPF / DKIM）；SendGrid 账号 | N12 | 阶段 1 | DNS 账号或由 IT 按我给的记录添加 |
| L17 | 同步开始日 T0 | N11 | 并行期开始前 | 日期 |
| L19 | **更多客户标准 PDF 订单样本**：已收到 1 份 McLane 的样本。F22 已确认订单行不是固定 4 行，所以还需要 2–3 份**产品组合不同**的样本（例如超过 4 个产品、或产品不是 Mango / Guava / Passion / Dragon 的），用来确认多出来的行在 PDF 里是表单字段还是普通文字；最好还有 1 份同一个 PO 的修订版 | N13–N14、N18、F22 | 阶段 5 开始前 | PDF 原件 |
| L20 | Sunberry 产品的 **客户 SKU 和单瓶 UPC 对照表**（例如 000410317 / 856128004075 = Mango 1L） | N18 产品匹配 | 阶段 5 开始前 | 模板 18.3 加 clientSku、unitUpc 两列 |
| L18 | T0 期初数据：每个物料 + 批号的余额；未完成订单和 BOL 清单（由 admin 准备） | N11 | T0 前 | 模板 18.8 / 系统表单 |
| L8 | 原料标准价（当季） | Q-INV-8 | 阶段 7 开始前 | 模板 18.4 rm_standard |
| L9 | 仓库是否有变化（外租仓库等） | Q-DATA-5 | 阶段 3 开始前 | 文字说明 |
| L10 | 箱、托盘、原料桶上的条码照片或样本；扫码枪型号 | Q-CNT-5、Q-CNT-6 | 阶段 8 开始前 | 照片 |
| L14 | 切换日 | Q-SYNC-8 | 并行期对账稳定后 | 日期 |

> 已完成：L13（[rubiconexotic.live](https://rubiconexotic.live/) 已配置域名和 HTTPS，无需另行提供公开域名）。L16 的 SendGrid 发信域名验证仍需配合。
>
> 已取消：L5（并入 L4）、L6（F11 已确认统一 400 L）、L11 / L12 / L15（F1 没有下单客户）。

---

## 21. 第二轮问题（N1–N23）

### 21.1 已确认（N1–N10）

| 编号 | 问题 | 决定 | 影响 |
|---|---|---|---|
| N1 | 数据库集群 | **长期使用 Atlas 免费集群**，接受每天只备份一次（RPO 24 小时） | 12、14、17 节 |
| N2 | 每日邮件与同步时间冲突 | 同步提前到 **16:30**，同步完成后自动生成草稿，admin 确认后发送 | 6.16、15.2 |
| N3 | 发信服务 | **不用 Microsoft 365，改用其它邮件服务**（具体见 N12） | 4.1、6.16 |
| N4 | 服务器 | **独立服务器**，与公司现有网站服务器无关 | 14 节 |
| N5 | 信任此设备 30 天 | 允许 | 5.3 |
| N6 | “重新开始”的含义 | **不导入历史数据**；物料编码沿用现有编码 | 3、15 节 |
| N7 | 首页署名 | Rubicon Food Products | 6.1 |
| N8 | buyer 销售发票 | ~~你会提供样本（L15）~~ → F1 已移除 | — |
| N9 | 编号细节 | 全部同意默认方案：BOL 日期取创建日；批号 NNN 全局递增并接续 Excel；同一产品同月沿用同一批号；每个客户各用一个发票前缀；Organic 200ml 与 1L 用同一套编号规则 | 8 节 |
| N10 | 并行期发票 | **并行期第一天就用系统正式开票**，Excel 停止开票 | 6.12、15 节 |
| N11 | T0 期初怎么接上 | **都不自动导入**，期初余额和未完成订单由 admin 手工录入（表单或模板上传）；之后每日同步按 Customer PO 更新这些订单 | 15.2、18.8 |
| N12 | 邮件服务 | **SendGrid** | 4.1、6.16 |

### 21.2 PDF 订单导入（N13–N23，已确认）

| 编号 | 问题 | 决定 |
|---|---|---|
| N13 | PDF 类型 | 支持电脑生成的 PDF（优先读表单字段，其次读文字层）；扫描件见 N22 |
| N14 | PDF 结构 | 一个 PDF 一个 PO；**所有客户用同一个标准格式**（Sunberry “BOL & PO Release Form”），系统维护一个全局模板 |
| N15 | 确认邮件 | 提交后自动给客户发“订单已收到”邮件（修订时发“订单已更新”） |
| N16 | 何时正式使用 | 订单模块切换到系统后才正式使用；并行期只测试模板 |
| N17 | 解析方式 | 样本带**可填写表单字段** → 直接读字段值（`pdfjs-dist`），不用 OCR |
| N18 | 同一 Customer PO 再次下发 | **未发货**：显示差异，admin 点“更新现有订单”（写入历史，旧 Release No. 保留）；**已发货**：阻止提交；**完全相同**：提示重复上传 |
| N19 | PickupDate（cargo ready） | 存为单独的**要求提货日期**；确认提货日期仍由 admin 填写 |
| N20 | 发货要求 | FIFO、不可双层堆放、须预约等说明带入订单的“发货要求”，并打印在 BOL 上 |
| N21 | 第 2 页 Pro Forma Invoice | 不用来生成订单；随原 PDF 保存，用来交叉核对数量、总箱数、重量、FCE / SID（只提示）；**不放进 BOL 文件包** |
| N22 | 扫描件 | **第一期不做 OCR**：显示预览，admin 手工录入 |
| N23 | 新收货地址 | admin 可以一键用 PDF 里的地址新建 ShipTo |

### 21.3 仍需确认

目前没有阻塞开发的问题。阶段 5 开始前需要提供更多 PDF 样本（L19）和 SKU / UPC 对照表（L20）。

### 21.4 甲方第一轮书面反馈（F1–F24，已落实到各节）

**新需求 / 变更**

| 编号 | 反馈 | 落实 |
|---|---|---|
| F1 | 没有下单客户，只有代工客户 | 移除 buyer 门户、产品目录、销售价、销售发票、自有产品；阶段 9 取消（1.4、6.8、6.12、16 节） |
| F2 | superadmin 可以控制 admin 和客户的访问权限 | 按用户配置：模块 无 / 查看 / 编辑、导出、admin 客户范围、模板；立即生效（5 节） |
| F3 | 新增配方表（以后可能增加新产品）；配方用来做计划、计算 | 配方管理 + 新产品向导 + 复制 / 版本对比（6.4.6）；生产计划页（6.6.5） |
| F4 | 原材料库存、进货等记录 | 原料管理页：实际 / 预估占用 / 预估可用，收货和领料记录（6.5.4） |
| F5 | 根据订单消耗：订单来时预估、虚拟扣减；生产完成后真实扣减；两者要区分 | 两层扣减：预估占用（不产生流水）+ 实际领料（6.6.5、9.4） |
| F6 | 新订单检查库存和原料是否足够 | 新订单检查，只警告（6.6.5、6.7.3） |
| F7 | 发货后可能退回，需要考虑 | 退货：按 BOL 登记，退回入库或报废，可选补发（6.9.6） |
| F8 | 发货时可能拆单，admin 需要介入、人工确认，数据不按公式算时系统不能报错 | 拆单、计算值手工改 + 原因、所有校验只警告并记录确认人、按实发关闭（6.9.2、6.7.3） |
| F9 | 数据界面要有筛选，能展示和下载数据 | 数据中心（6.10.1） |
| F23 | superadmin 需要看到每个客户的所有数据，比如库存结余 | 客户视图 + 后台客户切换（6.11） |

**对需求确认书第 5 节（Excel 疑点）的答复**

| 编号 | 对应疑点 | 甲方答复 | 落实 |
|---|---|---|---|
| F10 | 5.01 GTIN 重复 | 会提供所有产品的固定清单 | L4 |
| F11 | 5.02 Dragonfruit “+300” / 5.03 400 vs 500 | 统一用 400 L | 每批损耗默认 400 L，admin 可改（6.4.6、9.3） |
| F13 | 5.04 产品名写法不同 | 以 “100% Mango Juice” 写法为准 | 正式名称 + 别名（6.4.4） |
| F14 | 5.05 承运商拼写 | 正式名称 SABRETOOTH、GROUNDLINX、HIGHLIGHT | 承运商主数据 + 别名（6.4.3） |
| F15 | 5.06 OVERVIEW 13 列 | 对，按产品动态汇总 | 已在计划中 |
| F16 | 5.07 手写公式 | ✔ 同意以后直接填数值 | — |
| F17 | 5.08 物料没有编码 | 会提供编码清单 | L21 |
| F18 | 5.09 `#REF!`、6 周仓储、失效链接、VLOOKUP 范围 | 全部不要 | 发票不再显示金额英文大写；其它本来就不迁移（6.12.3） |
| F19 | 5.10 产品和地址两份 | 统一一份 | 主数据只维护一份（6.4.4） |
| F20 | 5.11 PDF 文件名和表单 PO 不一致 | ✔ | 以表单为准，提示确认 |
| F21 | 5.12 同一 PO 修订 | ✔，并提示 admin 介入 | 识别到修订 / 重复时通知 admin，原订单锁定新 BOL 直到处理（6.8.3 第 6 步） |
| F22 | 5.13 PDF 固定 4 行 | 不是固定 4 行 | 按实际行数读取，不限行数；仍需更多样本（L19） |
| F24 | 5.14 并行期只追加 | ✔ | — |

