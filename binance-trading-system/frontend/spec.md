# 币安交易系统 — 前端技术设计文档

## 一、项目概述

### 1.1 项目目标
为 binance-trading-system 后端构建 PC Web 端和移动 App 端，提供完整的数字资产交易体验，包括行情查看、K 线分析、下单交易、资产管理等核心功能。

### 1.2 交付范围
| 平台 | 技术栈 | 形态 |
|------|--------|------|
| PC 端 | Vue 3 + TypeScript + Vite | Web SPA |
| 移动端 | React Native + TypeScript | iOS / Android App |

---

## 二、后端接口对齐

### 2.1 REST API 列表

| 方法 | 路径 | 说明 | 对应服务 |
|------|------|------|----------|
| POST | /api/v1/auth/register | 用户注册 | user-service |
| POST | /api/v1/auth/login | 用户登录，返回 JWT | user-service |
| GET | /api/v1/user/profile | 获取用户信息 | user-service |
| GET | /api/v1/asset/balances | 获取用户资产列表 | asset-service |
| GET | /api/v1/asset/flow | 获取资产流水 | asset-service |
| POST | /api/v1/order | 下单（限价/市价） | order-service |
| DELETE | /api/v1/order/{id} | 撤单 | order-service |
| GET | /api/v1/order/{id} | 查询单个订单 | order-service |
| GET | /api/v1/order/open | 当前挂单列表 | order-service |
| GET | /api/v1/order/history | 历史订单列表 | order-service |
| GET | /api/v1/trade/history | 成交历史 | order-service |
| GET | /api/v1/market/klines | K 线历史数据 | market-service |
| GET | /api/v1/market/symbols | 交易对列表 | market-service |
| GET | /api/v1/market/depth | 深度快照 | market-service |

### 2.2 安全校验头部

所有需要认证的请求必须携带：
```
X-API-KEY: {api_key}
X-SIGNATURE: HMAC-SHA256(requestBody + timestamp)
X-TIMESTAMP: {unix_timestamp_ms}
Authorization: Bearer {jwt_token}
```

### 2.3 WebSocket 行情推送

| 频道 | 内容 | 推送频率 |
|------|------|----------|
| `{symbol}@depth` | 买卖 20 档深度 | 100ms |
| `{symbol}@trade` | 最新成交记录 | 实时 |
| `{symbol}@kline_{interval}` | K 线数据 | 1s/1m/5m/1h |
| `{symbol}@ticker` | 24h 行情概览 | 1s |

---

## 三、PC 端架构设计 (Vue 3)

### 3.1 技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| 框架 | Vue 3.4+ | Composition API |
| 语言 | TypeScript 5.x | 类型安全 |
| 构建 | Vite 5.x | 极速 HMR |
| 状态管理 | Pinia | 模块化 Store |
| 路由 | Vue Router 4 | SPA 路由 |
| HTTP | Axios | 请求拦截/签名 |
| K 线图 | lightweight-charts | TradingView 出品 |
| WebSocket | 原生 WebSocket | 行情订阅 |
| UI 组件 | 自研（暗色主题） | 交易系统专属风格 |
| 国际化 | vue-i18n | 多语言支持 |
| 工具库 | dayjs / big.js | 时间/高精度计算 |

### 3.2 目录结构

```
pc-web/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── main.ts                    # 入口
│   ├── App.vue                    # 根组件
│   ├── router/
│   │   └── index.ts               # 路由配置
│   ├── stores/
│   │   ├── auth.ts                # 用户认证 Store
│   │   ├── market.ts              # 行情数据 Store
│   │   ├── asset.ts               # 资产 Store
│   │   └── order.ts               # 订单 Store
│   ├── api/
│   │   ├── request.ts             # Axios 实例 + 拦截器
│   │   ├── auth.ts                # 认证 API
│   │   ├── market.ts              # 行情 API
│   │   ├── order.ts               # 订单 API
│   │   └── asset.ts               # 资产 API
│   ├── composables/
│   │   ├── useWebSocket.ts        # WebSocket 管理
│   │   ├── useKline.ts            # K 线数据逻辑
│   │   ├── useDepth.ts            # 深度数据逻辑
│   │   └── useSignature.ts        # HMAC 签名
│   ├── pages/
│   │   ├── Login.vue              # 登录页
│   │   ├── Register.vue           # 注册页
│   │   ├── Trade.vue              # 交易主页面
│   │   ├── Assets.vue             # 资产管理
│   │   ├── Orders.vue             # 订单管理
│   │   └── Profile.vue            # 个人中心
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.vue      # 顶部导航栏
│   │   │   ├── AppSidebar.vue     # 侧边栏
│   │   │   └── AppLayout.vue      # 主布局
│   │   ├── trade/
│   │   │   ├── KlineChart.vue     # K 线图表
│   │   │   ├── DepthChart.vue     # 深度图
│   │   │   ├── OrderBook.vue      # 订单簿（买卖盘口）
│   │   │   ├── OrderPanel.vue     # 下单面板
│   │   │   ├── OrderTable.vue     # 订单列表
│   │   │   ├── TradeTable.vue     # 成交记录
│   │   │   ├── TickerBar.vue      # 24h 行情条
│   │   │   └── SymbolSelector.vue # 交易对选择器
│   │   ├── asset/
│   │   │   ├── AssetList.vue      # 资产列表
│   │   │   └── AssetFlow.vue      # 资产流水
│   │   └── common/
│   │       ├── PriceText.vue      # 价格显示（红涨绿跌）
│   │       ├── SearchInput.vue    # 搜索输入框
│   │       └── LoadingSpinner.vue # 加载动画
│   ├── types/
│   │   ├── market.ts              # 行情类型定义
│   │   ├── order.ts               # 订单类型定义
│   │   ├── asset.ts               # 资产类型定义
│   │   └── auth.ts                # 认证类型定义
│   ├── utils/
│   │   ├── format.ts              # 数字/日期格式化
│   │   ├── signature.ts           # HMAC-SHA256 签名
│   │   └── constants.ts           # 常量定义
│   └── styles/
│       ├── variables.css           # CSS 变量（暗色主题）
│       ├── global.css             # 全局样式
│       └── trade.css              # 交易页面样式
```

### 3.3 页面布局

**交易主页面 (Trade) — 经典三栏布局：**

```
┌──────────────────────────────────────────────────────┐
│ AppHeader: Logo | 交易对搜索 | 24h 行情条 | 用户头像  │
├──────────┬───────────────────────┬───────────────────┤
│ 左侧边栏  │                      │   下单面板          │
│ (200px)  │                      │   (300px)          │
│          │      K 线图表          │                   │
│ 资产列表  │     (TradingView      │  [限价/市价] 切换  │
│ 币种     │      lightweight)     │  价格输入          │
│ 余额     │                      │  数量输入          │
│          │                      │  滑块百分比        │
│          │                      │  [买入/卖出] 按钮   │
│          ├───────────────────────┤                   │
│          │     深度图 / 订单簿     │                   │
│          │   (买盘绿 | 卖盘红)    │                   │
├──────────┴───────────────────────┴───────────────────┤
│ 底部: [当前委托] [历史订单] [成交记录] (Tab 切换)      │
│  表格: 时间 | 交易对 | 方向 | 价格 | 数量 | 状态 | 操作 │
└──────────────────────────────────────────────────────┘
```

### 3.4 路由设计

| 路由 | 页面 | 权限 |
|------|------|------|
| /login | 登录 | 公开 |
| /register | 注册 | 公开 |
| /trade | 交易主页面 | 需登录 |
| /trade/:symbol | 指定交易对 | 需登录 |
| /assets | 资产管理 | 需登录 |
| /orders | 订单管理 | 需登录 |
| /profile | 个人中心 | 需登录 |

### 3.5 数据流设计

```
┌─────────────────────────────────────────────────────┐
│  Pinia Stores                                       │
│                                                     │
│  authStore     marketStore     assetStore  orderStore│
│  (JWT/用户)    (行情/WebSocket) (资产数据)  (订单数据) │
└──────┬──────────────┬───────────────┬───────────────┘
       │              │               │
┌──────▼──────────────▼───────────────▼───────────────┐
│  API Layer (Axios)                                  │
│  - 请求拦截: 自动注入 JWT + HMAC 签名                │
│  - 响应拦截: 统一错误处理 / Token 刷新               │
└──────┬──────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────┐
│  WebSocket Manager                                  │
│  - 自动重连 + 心跳保活                                │
│  - 频道订阅/取消订阅                                  │
│  - 数据分发给对应 Store                               │
└─────────────────────────────────────────────────────┘
```

---

## 四、移动端架构设计 (React Native)

### 4.1 技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| 框架 | React Native 0.76+ | 跨平台原生 |
| 语言 | TypeScript 5.x | 类型安全 |
| 导航 | React Navigation 7 | 页面导航 |
| 状态管理 | Zustand | 轻量 Store |
| HTTP | Axios | 请求拦截/签名 |
| K 线图 | react-native-skia + 自研 | GPU 渲染 |
| 深度图 | react-native-svg | SVG 矢量 |
| WebSocket | 原生 WebSocket | 行情订阅 |
| 存储 | AsyncStorage | Token 持久化 |
| 图表 | victory-native | 辅助图表 |
| 工具 | dayjs / big.js | 时间/高精度 |

### 4.2 目录结构

```
mobile/
├── package.json
├── tsconfig.json
├── App.tsx
├── src/
│   ├── navigation/
│   │   ├── AppNavigator.tsx       # 主导航
│   │   ├── TradeNavigator.tsx     # 交易 Tab 导航
│   │   └── types.ts              # 导航类型
│   ├── stores/
│   │   ├── authStore.ts
│   │   ├── marketStore.ts
│   │   ├── assetStore.ts
│   │   └── orderStore.ts
│   ├── api/
│   │   ├── request.ts            # Axios 实例
│   │   ├── auth.ts
│   │   ├── market.ts
│   │   ├── order.ts
│   │   └── asset.ts
│   ├── hooks/
│   │   ├── useWebSocket.ts
│   │   ├── useKline.ts
│   │   ├── useDepth.ts
│   │   └── useSignature.ts
│   ├── screens/
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   ├── HomeScreen.tsx         # 行情首页
│   │   ├── TradeScreen.tsx        # 交易页面
│   │   ├── AssetScreen.tsx        # 资产页面
│   │   ├── OrderScreen.tsx        # 订单页面
│   │   └── ProfileScreen.tsx      # 个人中心
│   ├── components/
│   │   ├── trade/
│   │   │   ├── KlineChart.tsx     # 移动端 K 线
│   │   │   ├── DepthPreview.tsx   # 深度预览
│   │   │   ├── OrderPanel.tsx     # 下单面板
│   │   │   ├── OrderBook.tsx      # 订单簿
│   │   │   └── SymbolTicker.tsx   # 行情卡片
│   │   ├── market/
│   │   │   ├── MarketList.tsx     # 行情列表
│   │   │   └── SearchBar.tsx      # 搜索栏
│   │   └── common/
│   │       ├── PriceText.tsx
│   │       ├── BottomSheet.tsx
│   │       └── Toast.tsx
│   ├── types/
│   │   ├── market.ts
│   │   ├── order.ts
│   │   ├── asset.ts
│   │   └── auth.ts
│   ├── utils/
│   │   ├── format.ts
│   │   ├── signature.ts
│   │   └── constants.ts
│   └── theme/
│       ├── colors.ts
│       └── spacing.ts
```

### 4.3 导航结构

```
AppNavigator
├── AuthStack (未登录)
│   ├── LoginScreen
│   └── RegisterScreen
└── MainTabs (已登录)
    ├── HomeTab (行情首页)
    │   └── HomeScreen → 行情列表 → TradeScreen
    ├── TradeTab (交易)
    │   └── TradeScreen (symbol 参数)
    ├── AssetTab (资产)
    │   └── AssetScreen
    ├── OrderTab (订单)
    │   └── OrderScreen
    └── ProfileTab (我的)
        └── ProfileScreen
```

### 4.4 交易页面布局

```
┌──────────────────────────┐
│ ← 返回    交易对选择器     │
│ 价格: 65,000 │ +2.3% 24h  │
├──────────────────────────┤
│                          │
│     K 线图表 (紧凑)       │
│  [1m] [5m] [15m] [1h]   │
│                          │
├──────────────────────────┤
│ [买入] [卖出]  Tab 切换   │
│                          │
│  价格:  [___________]    │
│  数量:  [___________]    │
│  ┌──────┐ ┌──────┐      │
│  │ 25%  │ │ 50%  │      │
│  │ 75%  │ │ 100% │      │
│  └──────┘ └──────┘      │
│                          │
│  [买入 BTC] (绿色大按钮)  │
│                          │
├──────────────────────────┤
│ 深度预览 (买卖 10 档)      │
│ 卖盘红 | 买盘绿           │
└──────────────────────────┘
```

---

## 五、核心功能模块

### 5.1 行情模块

| 功能 | PC 端 | 移动端 |
|------|-------|--------|
| 实时价格 | WebSocket ticker 推送 | WebSocket ticker 推送 |
| K 线图 | lightweight-charts 完整交互 | react-native-skia 触摸缩放 |
| 深度图 | Canvas 双向柱状图 | SVG 双向柱状图 |
| 订单簿 | 实时买卖盘口表格 | 紧凑列表 + 进度条 |
| 最新成交 | 滚动列表 | 滚动列表 |
| 交易对搜索 | 搜索弹窗 + 收藏 | 搜索栏 + 收藏 |

### 5.2 交易模块

| 功能 | PC 端 | 移动端 |
|------|-------|--------|
| 限价单 | 价格/数量输入 + 滑块 | 价格/数量输入 + 百分比按钮 |
| 市价单 | 数量/金额输入 + 滑块 | 数量/金额输入 |
| 下单确认 | 二次确认弹窗 | 底部弹窗确认 |
| 撤单 | 订单列表一键撤单 | 滑动/长按撤单 |
| 当前委托 | 实时状态更新表格 | 卡片列表 |
| 历史订单 | 分页表格 | 无限滚动列表 |

### 5.3 资产模块

| 功能 | PC 端 | 移动端 |
|------|-------|--------|
| 总资产概览 | 折合估值 + 占比饼图 | 折合估值 + 币种列表 |
| 币种余额 | 表格: 可用/冻结/合计 | 卡片列表 |
| 资产流水 | 筛选 + 分页表格 | 筛选 + 无限滚动 |

### 5.4 用户模块

| 功能 | PC 端 | 移动端 |
|------|-------|--------|
| 注册/登录 | 表单 + JWT | 表单 + JWT + 生物识别 |
| 安全设置 | API Key 管理 / 密码修改 | API Key 管理 |
| 身份认证 | KYC 上传 | 拍照上传 |

---

## 六、设计规范

### 6.1 暗色主题配色

```
--color-bg-primary:    #0B0E11     (主背景 - 深黑)
--color-bg-secondary:  #1E2329     (卡片背景)
--color-bg-tertiary:   #2B3139     (输入框背景)
--color-border:        #2B3139     (边框)
--color-text-primary:  #EAECEF     (主文字)
--color-text-secondary:#848E9C     (次要文字)
--color-green:         #0ECB81     (涨 / 买入)
--color-red:           #F6465D     (跌 / 卖出)
--color-yellow:        #F0B90B     (品牌色)
--color-blue:          #1E90FF     (链接色)
```

### 6.2 移动端适配

```
--safe-area-top:    env(safe-area-inset-top)
--safe-area-bottom: env(safe-area-inset-bottom)
--tab-bar-height:   50px
--header-height:    44px
```

---

## 七、与后端服务对应关系

| 前端模块 | 后端服务 | 通信方式 |
|----------|----------|----------|
| 行情看板 | market-service | WebSocket (实时) + REST (历史) |
| 下单交易 | order-service | REST (下单/撤单) |
| 订单管理 | order-service | REST (查询) |
| 资产管理 | asset-service | REST (查询) |
| 用户认证 | user-service | REST (登录/注册) |
| 安全设置 | user-service | REST (API Key 管理) |

---
*文档版本: v1.0 | 更新日期: 2026-07-05*