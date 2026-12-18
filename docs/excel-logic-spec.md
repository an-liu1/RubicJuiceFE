# Excel 业务逻辑说明书（Sunberry 两个工作簿）

> 来源：`SunberryBOL_Jan2024.xlsm`（BOL 工作簿）与 `Sunberry_Production_Records_feb 2025.xlsm`（生产工作簿）。
> 解析方式：直接读取 OOXML（workbook/sheet XML、dataValidations、x14 扩展验证、conditionalFormatting、tables、pivotCache、externalLinks）+ 解压 `vbaProject.bin` 还原全部 VBA 源码。
> 原始解析产物（overview.md、sheets.md、vba/*.bas）未纳入本仓库。

---

## 0. 业务背景（从数据推断）

- **Rubicon Food Products**（Richmond Hill, ON）是 **代工厂（co-packer）**，为 **Sunberry Limited, LLC**（品牌方，Brighton MI / Miami FL）生产 **SunBerry Farms 1L 果汁**（12 盒/箱，75 箱/托盘）。
- Sunberry 下单（`SunBerry No.` 如 `12-9506`），对应其终端客户的 **Customer PO**（McLane、Michael Lewis、航空公司配餐等），Rubicon 出 **BOL** 发货。
- 大部分原料（浓缩汁、香精、纸盒）由 **Sunberry 提供（寄存/consignment）**；部分辅料（酸、糖、托盘、托盘膜、托盘纸）由 **Rubicon 提供**。
- Rubicon 每周向 Sunberry 开两张发票：**代工费**（按生产箱数 × 单价）+ **原料费**（Rubicon 提供的原料消耗 × 标准价 × 1.1）。另有 **6 周仓储** 计费逻辑。
- 历史外部链接显示还有 KiJu、SunRose、Organic 200ml 等其它代工项目 → 系统应 **支持多客户（client）**。

---

## 1. BOL 工作簿（订单 / 出货）

### 1.1 工作表清单与角色

| 工作表 | 类型 | 作用 |
|---|---|---|
| `Daily Task` | SOP | 操作员每日任务清单（录入昨日生产、扫描生产转移单、确认提货预约、监控原料、盘点实物库存、收集已发 BOL、发每日出货邮件） |
| `Dash` | 入口 | 按钮：Create BOL（UserForm）、旧的 Copy Sheet / Update PT Source |
| `OVERVIEW` | **主表**（结构化表 `BOL_OVERVIEW`，334 行） | 每个 Customer PO 一行：订单头 + 13 个产品数量列 + TOTAL + In System + BOL No. |
| `Sheet List` | 辅助 | 列出所有 sheet + VLOOKUP 创建日期 |
| `Open_Orders` | 报表（Pivot） | 未完成订单 × 产品数量；`B3 = TODAY()+2`，按确认日期 ≤ B3 汇总“需求量” |
| `FCE SID` | 主数据 | 产品 → 规格、FCE（FDA 罐头厂注册号 37631）、SID（工艺备案号） |
| `Master_BOL` | **模板** | BOL 单据模板 |
| `Master_BOL_TEST` | 测试模板 | 旧版 |
| `BOL_<CustomerPO>` × ~200 | **单据实例** | 每张 BOL 一个 sheet（5 种公式变体，均源自模板） |
| `Sunberry_Validation` | 主数据 | A–D：收货地址/客户（34 个）；E–F：产品描述 + UPC/GTIN-14 |
| `Validation2` | 报表 | Pivot 产品合计（GETPIVOTDATA） |

### 1.2 BOL 单据（`Master_BOL` → `BOL_<PO>`）字段

| 单元格 | 字段 | 规则 |
|---|---|---|
| A1–A3 | 抬头 | “Sunberry Limited, LLC C/O Rubicon Food Products, 1-180 Brodie Drive…” |
| N1 | Completed/Shipped | **验证：列表 YES/NO**（`'FCE SID'!F2:F3`）；条件格式 YES 绿 / NO 红；VBA 同步改 tab 颜色 |
| C5 | BOL # | 表单预填 `RUB-SB/<yyyy>/`，人工补 `MMDD-NNN`（如 `RUB-SB/2026/0825-003`） |
| C6 | SunBerry No. | 品牌方订单号 |
| C7 | Customer PO | **主键**（sheet 名 = `BOL_` + PO） |
| H5 | Ship To（全地址） | 来自 `Sunberry_Validation` 下拉 |
| V9 | Location（简称） | `VLOOKUP(H5, Sunberry_Validation!C:D, 2)` |
| C8 | Must Deliver By | 表单日期（模板默认 `TODAY()`） |
| D9 / H9 | Seal # / Transporter | 文本（承运商无主数据 → 有拼写错误：SABREETOOTH、GROUNDLIX） |
| 行 12–33 | 明细（最多 **22 行**） | Serial、FCE、SID、Product、Lot No.、Date、Pallet No.、Number of cases、# of pallets |
| B/C 列 | FCE / SID | `VLOOKUP(Product, FCESID, 3/4)`，为 0 时显示空 |
| D12:G33 | Product | **验证：列表** `Sunberry_Validation!E2:E16` |
| K 列 | # of pallets | `IF(J/153 > INT(J/75), ROUND(J/75,1), J/75)` → 按 **75 箱/托盘** 折算 |
| J12:J33 | Cases | 条件格式：=0 / >75 / <75 三色（提示非整托） |
| J34 | 总箱数 | `SUM(J12:J33)` |
| K34 / E35 | 总托盘数 | `ROUNDUP(SUM(K12:K33),0)` |
| K35 | 毛重 | `TEXT(28.33*总箱数 + 50*总托盘数) & " Lbs"`（28.33 lb/箱，50 lb/托盘） |
| M12:N | 产品汇总 | 打开状态用 `GROUPBY` 公式；YES 后由 VBA 冻结为静态值 |
| V12:W25 | 固定产品清单汇总 | V 列 **验证：列表** `Sunberry_Validation!E2:E22`；W = `VLOOKUP(V, M:N)` |
| 签名区 | Driver's Signature、Print Name、Transport Company、Trailer#、Date | 纸面签字 |

### 1.3 VBA 流程（BOL）

- **CreateBOL（UserForm）**
  - 初始化：BOL# 前缀 `RUB-SB/yyyy/`；地址列表 = `Sunberry_Validation!A2:A38`；产品列表 = `E2:E25`；日期 = 今天。
  - 选地址 → 预览全地址（按编号 “N.” 匹配）。
  - **校验**：Customer PO 必填；`BOL_`+PO ≤ 31 字符；不含 `\ / : ? * [ ]`；不能以 `'` 结尾。
  - **重复检测**：已存在同名 sheet 或 OVERVIEW 中已有该 PO → 询问是否“删除并重建”。
  - 复制 `Master_BOL` → 填表头 → 清空明细 → 改名 → 在 OVERVIEW 插入/替换行（Date Created = 今天、Location、Must Deliver By、Transporter）→ 删除旧行与旧 sheet；失败时**回滚**。
  - **AddButton**：输入 产品 + 批号 + 箱数 → **按 75 箱拆行**（一行一托），写到第 12 行起；到第 34 行报 “Capacity reached”。
  - ClearButton：确认后清空 B12:H33。
- **Workbook_SheetChange**
  - 改 OVERVIEW 第一列（PO）→ 从对应 BOL sheet 回填整行。
  - 改 BOL 的 N1：YES → 冻结汇总；NO → 恢复实时汇总。
  - 改 BOL 明细 D12:J33 → 重写汇总（无 GROUPBY 时）。
  - **任何 BOL 变更 → 立即重写 OVERVIEW 对应行**（值，不用公式）。
- **ExpectedOverviewValue**：OVERVIEW 13 个产品列 = `SUMIF(BOL!D12:D33, 产品全名, BOL!J12:J33)`；G=N1（NO 显示空）；Z（In System）=N1；AA=BOL#。
- **CheckOverview（打开时自动）**：逐行比较 OVERVIEW 与 BOL sheet → 生成 `OVERVIEW_CHECK` 差异表，可一键修复；**不在 13 列内的产品**（如 Dragon Fruit Nectar）提示“未计入 TOTAL”。
- Open_Orders 刷新时重建高亮规则：确认日期 ≤ B3 的行标绿。
- 其它：`ListAllSheets`、`ExportCalendarJson`（调用本地 Python 生成 `calendar_data.json`）、`RefreshEverything`。

### 1.4 OVERVIEW 表（=订单总表）

列：Customer PO#、Suberry No.（超链接到 BOL sheet）、Date Created、Date Shipped、Confirmed Date、Confirmed Time（提货预约）、Completed?（YES / NO / CANCELLED）、Remarks、Location、Must Deliver By、Transporter、Mango、Guava、DF、PF、Apple、Orange、Orange FRENCH、Pineapple、Cranberry、M. Nectar、Tomato CA、Tomato US、Apple FRENCH、TOTAL（`SUM(L:X)`）、In System、BOL No.

条件格式：Completed? 含 “CANCELLED” / =YES / ≠YES；In System = NO 高亮；**PO 重复、BOL No. 重复**高亮（=唯一性约束）。

---

## 2. 生产工作簿（库存流水 / 生产 / 开票）

### 2.1 工作表清单与角色

| 工作表 | 类型 | 作用 |
|---|---|---|
| `DASHBOARD` | 入口 | 6 个按钮（Open Stock / Receiving / Production / Shipping / Adjustment / Invoice）+ 每个 FG 的 Free Stock、Allocated、Total Req、Req |
| `Material_Records` | **核心流水账**（表 `MatRec`，~19,720 行） | 所有原料、包材、成品的出入库流水 |
| `Data_Sheet` | 主数据 | Movement Type 及符号；物料类别；托盘纸类型；托盘类型 |
| `Master_Material_List` | 主数据 | 物料主档 ~100 项：名称、类别、供应方、Sage Code、单位、包装规格（kg/桶） |
| `Master_Recipe_List` | 主数据 | **BOM**：每个成品类别下的组成物料（成品、纸盒、瓶盖、吸管条、托盘纸、托盘、缠绕膜、水、浓缩汁、酸、香精） |
| `Mango`、`Guava`… ×16 | 配方/QC 批次单 | 配比 %、每批 kg、Brix/酸度/果汁含量、密度、出箱率、成本、规格 |
| `Raw Mat Request` | 计划 | 按需求箱数算批次、浓缩汁 kg、桶数 |
| `Production_Summary` | 报表（Pivot） | 按日期/产品/批号汇总生产；生成 “Lot Code #… (产品) N cs [日期]” 文本 |
| `Shipping Summary` | 报表（Pivot） | 按日期/产品/批号/PO 汇总出货；生成 “BOL #PO (产品…)” 文本 |
| `Inventory Balance` | 报表 | FG 库存、已分配、当日需求、可用、需生产 |
| `Material Balance` | 报表 | Sunberry 所有物料余额 + 卷/托/桶换算 |
| `6 Wk Storage Material Balance` | 报表（隐藏） | 6 周仓储计费 |
| `BOL_OVERVIEW` | **外部导入** | Power Query 从 BOL 工作簿导入 OVERVIEW |
| `Open_Orders` | 报表 | 库存 vs 订单（按日期截止） |
| `Invoices ->`（表 `Table3`） | 日志 | 每周发票：起止日期、周数、代工费、原料费、箱数 |
| `Invoice_<period>` | 单据 | **代工费发票** |
| `Invoice_<period> add` | 单据 | **原料费发票** |
| `Customer List` | 主数据（重复） | 收货地址 + GTIN（与 BOL 工作簿重复维护） |
| `Pallet Qty_FG` / `Pallet Qty_RM` | 报表 | 成品/原料占用托盘数 |

### 2.2 `MatRec` 流水账字段与计算

| 列 | 字段 | 规则 |
|---|---|---|
| A | Date | |
| B | Movement Type | **验证：列表** `activitytype` = Data_Sheet!A2:A8；条件格式按类型着色 |
| C | Materials/Paper/Finished Goods | **验证：列表** `PM` = Master_Material_List!A2:A102 |
| D | Code | `VLOOKUP(物料, Master_Material_List, 4)` → Sage Code |
| E | Category | VLOOKUP 列 2 |
| F | Unit | VLOOKUP 列 5（Case / Kg / Piece / Drum / Pail） |
| G | Kg/Unit | VLOOKUP 列 6（桶/罐规格） |
| H | Unit 1 | Drum/Pail → `Kg`，其它同 Unit |
| I | Qty | 桶/罐数量 |
| J | Lot Code | 格式 `MM/YY/RMM-NNN`（如 `12/26/R12-960`） |
| K | Customer PO | 出货时填 |
| L | Qty1 | `Kg/Unit × Qty`（桶/罐），或直接数量 |
| M | **Qty2（带符号）** | `VLOOKUP(MovementType, Data_Sheet!A:B, 2) × Qty1` |
| N | Supplier | VLOOKUP 列 3（Rubicon / SunBerry） |
| O | Remarks | |

**Movement Type 符号**：Production +1、Open Stock +1、Receiving +1、Adjustment +1（数量本身可为负）、Shipping −1、Issue −1、Sample −1。

**数据质量问题**：流水中大量手写公式（如 `=3054+75`、`=L61*146/1000000`）；VLOOKUP 范围不一致（`$F$102` / `$F$103` / `$F$105`）；个别行引用外部文件 `[47]`；有一行无编码（“Oragnic Liquid Sugar”）。

### 2.3 VBA 表单（生产）

- **Receiving / Shipping / Adjustment / OpenStock**（同一模式）
  - 选类别（Data_Sheet D2:D7）→ AdvancedFilter 出该类物料 → 选物料。
  - 单位提示：成品 = Cases；Laminate/Packaging = Pcs；Dry Ingredient = Kg；其它（桶/罐）= Kg + 自动带出规格。
  - **校验**：数量必须为数字；确认对话框。
  - 写入 MatRec 一行（日期、类型、物料、批号、PO、数量；桶/罐写 Qty + 规格，否则直接写 Qty1；备注）。
- **Production → FP（核心）**
  - 选成品（Master_Recipe_List K11:K35）→ 按类别 AdvancedFilter 出 BOM。
  - 输入生产箱数后：
    - 批次数 = `MRound(箱数 / 每批预期箱数, 0.5)`，弹窗提示。
    - 理论果汁量 = 每批升数 × 批次数；实际用量 = 箱数 × 12 L；损耗/增益 L 及 %，写入备注 “Juice Mix: X Lts. Loss: Y Lts. Z%.”。
    - 8 种原料建议用量 = 配方每批 kg × 批次数（> 150 kg 取整到 1，否则到 0.1）。
  - 提交后写入多行：
    1. **Production**：+箱数，带批号，整行标黄。
    2. Issue 纸盒：用量 = 输入值；备注 “Paper Loss: (纸盒 − 箱数×12) Pieces, %”。
    3. Issue Helicap（瓶盖）= 纸盒数。
    4. Issue LS-strip（kg）= 纸盒数 × 146 / 1,000,000。
    5. Issue 托盘纸（类型 + 数量）。
    6. Issue 托盘（类型 + 数量）。
    7. Issue 缠绕膜 = `(48+40) × 2 × 2.54 / 1000 × 25 × 托盘数`。
    8. Issue 原料 ×8（可修改建议值）。
  - BOM 第 i 行为空时提前结束。
- **Invoicing**
  - 默认区间为上周到今天；**校验：结束 ≥ 开始，且 ≤ 7 天**。
  - 写入 StartDate / EndDate → 按日期筛选数据透视表 → 生成两张发票。
  - 写发票日志（Table3）前检查**区间是否与已有记录重叠**，重叠时询问。
  - 两张发票导出 PDF 到 `F:\…\Invoices\`，再用 Outlook 起草邮件（收件人、抄送写死在代码里）。
- 其它
  - `FilterPivotDates*`：给 6 周仓储的透视表按日期筛选。
  - `SpellNumberEDP`：金额转英文大写。
  - `Fix_Conditional_Formatting`：修复条件格式。
  - `RefreshEverything`：刷新到 BOL 工作簿的 Power Query 连接。

### 2.4 报表计算

- **Inventory Balance（成品）**
  - Total = Σ Qty2（Finished Goods）。
  - Allocated = 全部未完成订单量（来自 Open_Orders）。
  - Today Req = 截止日期前到期的订单量。
  - Free Stock = max(Total − Allocated, 0)。
  - Need To Produce = max(Allocated − Total, 0)。
  - 当 Today Req > Total 时高亮。
- **Open_Orders（生产工作簿）**：按产品统计 4 个数：Free Stock、All Order Pending、到截止日 E5 的需求、今天到 E5 的需求。库存不足时高亮。
- **Material Balance（Sunberry 物料）**：按 类别 / 编码 / 物料 / 单位 汇总 Σ Qty2，负数标红，并做单位换算：
  - 纸盒：/7000 = 卷，卷 /5 = 托，/12 = 可产箱数。
  - Helicap：/105000 = 托。
  - 浓缩汁：kg / 桶规格 = 桶，桶 /4 = 托。
- **6 Wk Storage**
  - H = 截至结束日的余额。
  - I = H − 近 42 天的净变动，近似为存放超过 6 周的量。
  - 计费量 = min(H, I)，小于 0.1 时取 0。
  - 换算成罐 / 托：香精按罐重，4 罐 = 1 托；纸盒 7000 张 = 1 卷，5 卷 = 1 托。
- **Pallet Qty**：
  - 成品托数 = ROUNDUP(箱数 / 75)。
  - 原料单位数 = ROUNDUP(kg / 每单位 kg)；托数 = ROUNDUP(单位数 / 每托单位数)。
  - 总托数 = 成品 + 原料。
- **Raw Mat Request**
  - 每批箱数 = (每批升数 − 500 L 损耗) / 12。
  - 批次 = CEILING(需求箱数 / 每批箱数, 0.5)。
  - 浓缩汁 kg = 批次 × 每批用量。
  - 桶数 = CEILING(kg / 桶规格)。
- **配方批次单**（以 Mango 为例）
  - 水% = 100 − Σ 其它配料%；每批 kg = 批量 × %。
  - 每箱克数 = 12 × 密度 × % × 10；桶数 = kg / 桶规格。
  - Brix = Σ(原料 Brix × %)；酸度 = Σ(% × 原料酸度)；果汁含量 = 果汁 Brix / 100% 果汁的 Brix。
  - 密度 = `Brix/(258.6 − (Brix/258.2)×227.1) + 1`；升数 = kg / 密度；预期箱数 = (升数 − 400) / 12。
  - 规格：Brix ±0.2、酸度 ±0.02、维 C、pH。
  - 成本 = 果汁成本 + 包材（纸盒 0.14×12、瓶盖 0.025×12、箱 0.38、托盘 15/75）+ 3% 损耗 + 代工费 2.46 + 运费 1400/18/75；再算毛利 30%、零售 40%，USD/CAD = 1.32。
- **代工费发票**
  - 行：区间内每个 产品 × 批号 的 Production 箱数 × 单价（Tomato 3.50，其余 2.70 CAD）。
  - LPO = `RP`+yymmdd；生产日期 = 结束日；开票日 = +3 天；到期日 = +30 天。
- **原料费发票**
  - 行：区间内 Rubicon 提供的原料 Issue 量 × 标准价 × 1.10。
  - LPO = `RP`+yymmdd+`-2`；标准价表写在发票页上，有季度版本（如 “Q4 2026 price”）。

---

## 3. 表间 / 工作簿间关系

```mermaid
flowchart LR
  subgraph BOL[SunberryBOL_Jan2024.xlsm]
    SV[Sunberry_Validation\n地址/产品/GTIN] --> MB[Master_BOL 模板]
    FCE[FCE SID] --> MB
    MB -->|CreateBOL 复制| BS[BOL_PO × 200]
    BS -->|VBA 实时写值| OV[OVERVIEW 表 BOL_OVERVIEW]
    OV --> OO1[Open_Orders Pivot]
    OV --> V2[Validation2 Pivot]
    OV --> SL[Sheet List]
  end
  subgraph PROD[Sunberry_Production_Records.xlsm]
    DS[Data_Sheet 类型/符号] --> MR[Material_Records MatRec]
    MML[Master_Material_List] --> MR
    MRL[Master_Recipe_List BOM] --> FP[Production/FP 表单]
    RCP[配方页 Mango…] --> FP
    FP --> MR
    FORMS[Receiving/Shipping/Adj/OpenStock 表单] --> MR
    MR --> PS[Production_Summary]
    MR --> SS[Shipping Summary]
    MR --> IB[Inventory Balance]
    MR --> MBAL[Material Balance]
    MR --> WK6[6 Wk Storage]
    MR --> PQ[Pallet Qty FG/RM]
    MR --> INV1[Invoice 代工费]
    MR --> INV2[Invoice add 原料费]
    INV1 & INV2 --> T3[Invoices 日志 Table3]
    BOV[BOL_OVERVIEW 导入] --> OO2[Open_Orders]
    IB <--> OO2
    IB --> DB[DASHBOARD]
  end
  OV ==Power Query==> BOV
  BS -.人工按 BOL 录 Shipping.-> MR
```

**关键断点**（系统化后要消除的）：

1. 出货在 BOL 工作簿开单，却要**人工**到生产工作簿再录一遍 Shipping（OVERVIEW 的 “In System” 列就是用来追踪这件事的）。
2. 产品、地址在两个工作簿各维护一份（Sunberry_Validation 和 Customer List）。
3. OVERVIEW 写死了 13 个产品列，新产品进不了汇总。
4. 存在 49 个失效的外部链接，以及 `#REF!` 错误（发票金额大写、6 周仓储表）。
5. 每张 BOL 一个 sheet，已有 200+ 张，性能差，需要 VBA 来同步和校验。

---

## 4. 验证规则 → 系统规则映射

| Excel 规则 | 系统实现 |
|---|---|
| Customer PO 必填 + 字符限制 + 重复提示 | `orders`：`{clientId, customerPO}` 唯一索引；DTO `@IsNotEmpty`；重复时 409 |
| BOL No. 重复高亮 | `bols.bolNo` 唯一索引；按规则自动生成 |
| Product 下拉（列表验证） | 前端 `el-select` 只列出 active 的成品；后端校验 itemId 存在且 type=FG |
| Completed? YES/NO/CANCELLED | 订单状态机 `open → confirmed → shipped / cancelled` |
| 一行 ≤75 箱、最多 22 行 | 按 `casesPerPallet` 自动拆行；BOL 不再限制 22 行，PDF 自动分页 |
| Movement Type 列表 + 符号 | `movementType` 枚举 + 服务端符号表；Adjustment 允许正负 |
| 物料必须在主档内 | `itemId` 外键校验，不允许自由文本 |
| 数量必须为数字 | DTO `@IsNumber() @Min(0)`（Adjustment 允许负数） |
| 选了成品才能生产 | 生产单必填 fgItemId 且该成品必须有 active 配方 |
| 发票区间 ≤7 天且结束 ≥ 开始；重叠提示 | 服务端校验；重叠返回 warning，需要确认后才能提交 |
| 负库存标红 | 报表标红；可配置为禁止出库导致负库存 |
| 订单需求 > 库存高亮 | 仪表盘预警 |
| OVERVIEW ↔ BOL 一致性检查 | 单一数据源，不再需要；保留“未录入系统”类异常报告 |
