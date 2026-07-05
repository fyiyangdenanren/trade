# 类币安交易系统 — 技术规格文档

## 一、项目概述

### 1.1 项目目标
构建一套基于 Java 生态的高性能、高可用数字资产交易系统，对标币安核心交易能力，支持现货/合约交易、多币种资产管理、实时行情推送与风控合规。

### 1.2 核心指标
| 指标 | 目标值 |
|------|--------|
| 撮合引擎延迟 | < 1ms (P99) |
| 订单吞吐量 | > 100,000 TPS |
| 行情推送延迟 | < 100ms |
| 系统可用性 | 99.99% |
| 数据一致性 | 最终一致性 (TCC + 本地消息表) |

---

## 二、系统总体架构

### 2.1 分层架构

```
┌─────────────────────────────────────────────────────┐
│                   API Gateway (Spring Cloud Gateway) │
│        限流 / 鉴权 / 签名校验 / 路由转发 / WAF        │
├──────────┬──────────┬──────────┬──────────┬─────────┤
│ 用户服务 │ 资产服务 │ 订单服务 │ 行情服务 │ 风控服务 │
│ (User)   │ (Asset)  │ (Order)  │ (Market) │ (Risk)  │
├──────────┴──────────┴──────────┴──────────┴─────────┤
│           消息中间件层 (RocketMQ / gRPC)              │
├─────────────────────────────────────────────────────┤
│                   数据层                              │
│   MySQL (分库分表)  │  Redis (缓存/会话)              │
│   HSM (密钥存储)    │  ClickHouse (K线存储)           │
└─────────────────────────────────────────────────────┘
```

### 2.2 核心服务职责

| 服务 | 职责 | 通信方式 |
|------|------|----------|
| **用户服务** | 注册/登录、KYC、权限管理 | HTTP REST + gRPC |
| **资产服务** | 多币种钱包、充提、冻结/解冻 | gRPC (同步) |
| **订单服务** | 下单/撤单、订单簿、撮合引擎 | RocketMQ (异步) |
| **行情服务** | 实时行情、K线聚合、深度推送 | WebSocket |
| **风控服务** | 异常检测、反洗钱、频率限制 | gRPC (同步) |

---

## 三、核心技术栈

### 3.1 框架与基础设施

| 类别 | 技术选型 | 版本 | 说明 |
|------|----------|------|------|
| 基础框架 | Spring Boot | 3.2.x | 微服务基础 |
| 微服务治理 | Spring Cloud | 2023.0.x | 服务注册/发现/配置 |
| 服务注册 | Nacos | 2.3.x | 替代 Eureka |
| 配置中心 | Nacos Config | 2.3.x | 动态配置管理 |
| API 网关 | Spring Cloud Gateway | 4.x | 统一入口 |
| 网络通信 | Netty | 4.1.x | 高性能网络框架 |
| RPC 框架 | gRPC | 1.60.x | 服务间同步调用 |
| 消息队列 | RocketMQ | 5.2.x | 异步消息/撮合事件 |
| ORM | MyBatis-Plus | 3.5.x | 数据库访问 |
| 分库分表 | ShardingSphere | 5.5.x | 数据分片 |
| 容器编排 | Kubernetes | 1.29+ | 部署与滚动更新 |

### 3.2 数据存储

| 存储 | 用途 | 说明 |
|------|------|------|
| MySQL 8.0 | 用户、订单、资产、流水 | 分库分表，主从读写分离 |
| Redis 7.x | 实时行情缓存、用户会话、分布式锁 | Cluster 模式 |
| ClickHouse | K线历史数据 | 列式存储，时序查询优化 |
| HSM | 用户私钥存储 | 硬件加密模块 |

### 3.3 序列化与协议

| 协议 | 用途 | 说明 |
|------|------|------|
| Protobuf 3 | gRPC 服务间通信 | 高效二进制序列化 |
| JSON | REST API 对外接口 | 兼容性好 |
| WebSocket + Protobuf | 行情实时推送 | 低延迟推送 |

---

## 四、核心业务模块实现

### 4.1 账户与资产系统

**数据模型：**

```sql
-- 用户资产表 (按 user_id 哈希分表)
CREATE TABLE t_asset_${hash} (
    id          BIGINT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    currency    VARCHAR(16) NOT NULL,       -- 币种: BTC, ETH, USDT
    available   DECIMAL(36,18) NOT NULL,    -- 可用余额
    frozen      DECIMAL(36,18) NOT NULL,    -- 冻结余额
    version     BIGINT NOT NULL DEFAULT 0,  -- MVCC 乐观锁版本号
    created_at  DATETIME NOT NULL,
    updated_at  DATETIME NOT NULL,
    UNIQUE KEY uk_user_currency (user_id, currency)
);

-- 资产流水表
CREATE TABLE t_asset_flow_${hash} (
    id          BIGINT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    currency    VARCHAR(16) NOT NULL,
    type        TINYINT NOT NULL,           -- 1:充值 2:提现 3:下单冻结 4:成交解冻
    amount      DECIMAL(36,18) NOT NULL,
    balance     DECIMAL(36,18) NOT NULL,    -- 操作后余额
    ref_id      BIGINT,                     -- 关联业务ID
    created_at  DATETIME NOT NULL
);
```

**原子性保证：**
- 使用 MySQL `MVCC` (version 字段) 实现乐观锁更新余额
- 跨服务场景使用 Redis RedLock 分布式锁作为兜底
- 扣款/入账操作统一使用 `UPDATE ... SET available = available - ?, version = version + 1 WHERE version = ? AND available >= ?`

### 4.2 订单簿与撮合引擎

**数据结构：**

```java
// 买单簿: 价格从高到低 (ConcurrentSkipListMap 天然有序)
ConcurrentSkipListMap<BigDecimal, OrderQueue> bidBook = new ConcurrentSkipListMap<>(Comparator.reverseOrder());

// 卖单簿: 价格从低到高
ConcurrentSkipListMap<BigDecimal, OrderQueue> askBook = new ConcurrentSkipListMap<>();

// 价格对应的订单队列 (FIFO 时间优先)
class OrderQueue {
    ConcurrentLinkedDeque<Order> orders;  // 同价订单按时间排序
    BigDecimal totalVolume;                // 该价位总数量
}
```

**撮合流程：**

```
1. 新订单到达 → Disruptor RingBuffer
2. EventHandler 消费事件:
   a. 市价单: 按对手方最优价格逐档成交
   b. 限价单: 从对手方订单簿查找匹配价格
   c. 部分成交: 剩余数量挂入订单簿
3. 成交结果 → RocketMQ (通知资产服务、行情服务)
4. 资产服务消费消息: 解锁冻结资产，划转成交金额
```

**复杂度：** 价格查询 O(1)，插入/删除 O(log N)

### 4.3 行情推送与 K 线

**WebSocket 推送通道：**

| 频道 | 内容 | 频率 |
|------|------|------|
| `depth@{symbol}` | 买卖 20 档深度 | 100ms 增量推送 |
| `trade@{symbol}` | 最新成交记录 | 实时 |
| `kline@{symbol}_{interval}` | K 线数据 | 1s / 1min / 5min / 1h |

**K 线聚合策略：**
- 服务端使用时间窗口聚合，内存中维护当前周期 OHLCV
- 窗口闭合后将 K 线写入 ClickHouse
- Redis 缓存最近 N 根 K 线供快速查询

**数据模型：**

```sql
-- ClickHouse K线表
CREATE TABLE t_kline (
    symbol      String,
    interval    String,          -- 1s, 1m, 5m, 15m, 1h, 1d
    open_time   DateTime64(3),
    close_time  DateTime64(3),
    open        Decimal(36,18),
    high        Decimal(36,18),
    low         Decimal(36,18),
    close       Decimal(36,18),
    volume      Decimal(36,18),
    quote_volume Decimal(36,18),
    trades      UInt32
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(open_time)
ORDER BY (symbol, interval, open_time);
```

### 4.4 风险控制与合规

**风控规则引擎：**

| 规则类型 | 检测内容 | 处理动作 |
|----------|----------|----------|
| 频率限制 | 单用户/单IP 下单频率 | 超过阈值拒绝 |
| 异常下单 | 自成交、洗售、价格操纵 | 告警+冻结账户 |
| 资金异动 | 大额充提、异常转账 | 人工审核 |
| 反洗钱 (AML) | 可疑交易模式 | 上报合规系统 |

**实现方式：**
- 基于滑动窗口 + Redis 实现频率计数
- 规则引擎使用 Drools 或自研轻量级规则 DSL
- 风控服务通过 gRPC 同步调用，在订单落库前拦截

---

## 五、数据一致性与性能

### 5.1 分布式事务 (TCC 模式)

**下单冻结资产流程：**

```
┌──────────┐    Try(冻结)     ┌──────────┐
│ 订单服务  │ ────────────────> │ 资产服务  │
│          │ <──────────────── │          │
│          │   Confirm/Cancel  │          │
└──────────┘                  └──────────┘
      │                            │
      │  Try: 创建订单(状态=待确认)   │  Try: 冻结用户资产
      │  Confirm: 订单状态→已提交    │  Confirm: 冻结→已扣除
      │  Cancel: 订单状态→已取消     │  Cancel: 解冻资产
```

**本地消息表补偿：**

```sql
CREATE TABLE t_tx_message (
    id          BIGINT PRIMARY KEY,
    topic       VARCHAR(64) NOT NULL,
    message_key VARCHAR(128) NOT NULL,
    payload     TEXT NOT NULL,
    status      TINYINT NOT NULL DEFAULT 0,  -- 0:待发送 1:已发送 2:已消费
    retry_count INT DEFAULT 0,
    created_at  DATETIME NOT NULL,
    INDEX idx_status_created (status, created_at)
);
```

### 5.2 高并发优化

**Disruptor 无锁队列：**

```java
// 撮合事件 Disruptor 配置
Disruptor<MatchEvent> disruptor = new Disruptor<>(
    MatchEvent::new,
    1024 * 1024,              // RingBuffer 大小
    r -> {                    // 线程工厂
        Thread t = new Thread(r);
        t.setName("match-engine");
        return t;
    },
    ProducerType.MULTI,       // 多生产者
    new BusySpinWaitStrategy() // 低延迟等待策略
);
```

**其他优化：**
- 热点数据全部内存化 (订单簿、最新行情)
- 使用对象池复用 MatchEvent 对象，减少 GC 压力
- 关键路径 Zero-Copy (Netty DirectBuffer)

### 5.3 数据库分片设计

| 表 | 分片策略 | 分片数 |
|----|----------|--------|
| t_user | user_id % 64 | 64 |
| t_asset | user_id % 64 | 64 |
| t_order | 按日分区 + symbol 哈希 | 128 |
| t_trade | 按日分区 + symbol 哈希 | 128 |
| t_asset_flow | user_id % 64 | 64 |

---

## 六、安全与运维部署

### 6.1 安全防护

| 层级 | 措施 | 说明 |
|------|------|------|
| 传输层 | TLS 1.3 | 全链路加密 |
| 网络层 | WAF + DDoS 防护 | 云原生防护 |
| 应用层 | API 签名校验 (HMAC-SHA256) | 防篡改+重放攻击 |
| 应用层 | 频率限制 (令牌桶算法) | 按 API Key 限流 |
| 数据层 | HSM 硬件加密存储私钥 | 用户资产安全 |
| 数据层 | 敏感字段 AES-256 加密 | 手机号/邮箱 |

### 6.2 监控与告警

```
┌──────────────────────────────────────────┐
│  Prometheus 指标采集                       │
│  ├── 业务指标: 下单量/成交额/活跃用户        │
│  ├── 技术指标: QPS/延迟/错误率/JVM GC       │
│  └── 基础设施: CPU/内存/磁盘/网络            │
├──────────────────────────────────────────┤
│  Grafana 可视化大盘 + AlertManager 告警    │
│  ├── 服务健康度大盘                         │
│  ├── 交易业务大盘                           │
│  └── 告警规则: 撮合延迟>5ms / 错误率>1%     │
└──────────────────────────────────────────┘
```

### 6.3 灰度发布

- 使用 K8s Deployment 滚动更新策略 (`maxSurge: 1, maxUnavailable: 0`)
- 通过 Istio 流量管理实现按比例灰度 (5% → 20% → 100%)
- 每次发布监控错误率、延迟，异常自动回滚

---

## 七、项目模块结构

```
binance-trading-system/
├── pom.xml                          # 父 POM，依赖管理
├── common/                          # 公共模块
│   ├── common-core/                 # 通用工具类、异常定义
│   ├── common-protobuf/             # Protobuf 定义与生成的 Java 类
│   └── common-security/             # 签名校验、加密工具
├── gateway/                         # API 网关
│   └── src/main/
├── services/
│   ├── user-service/                # 用户服务 (注册/登录/KYC)
│   ├── asset-service/               # 资产服务 (钱包/充提/冻结)
│   ├── order-service/               # 订单服务 (下单/撤单/撮合引擎)
│   │   ├── match-engine/            # 撮合引擎子模块
│   │   └── order-book/              # 订单簿子模块
│   ├── market-service/              # 行情服务 (K线/深度/WebSocket)
│   └── risk-service/                # 风控服务 (规则引擎/AML)
├── deploy/                          # 部署配置
│   ├── docker/                      # Dockerfile
│   ├── k8s/                         # K8s YAML
│   └── sql/                         # 数据库初始化脚本
└── docs/                            # 文档
```

---

## 八、实施计划

### Phase 1 — 基础设施搭建 (Week 1-2)
- [ ] 父 POM 与 common 模块搭建
- [ ] Nacos 注册中心与配置中心
- [ ] Spring Cloud Gateway 网关骨架
- [ ] MySQL 分库分表初始化脚本
- [ ] Redis Cluster 配置
- [ ] Protobuf 协议定义

### Phase 2 — 用户与资产服务 (Week 3-4)
- [ ] 用户服务: 注册/登录/认证 (JWT)
- [ ] 资产服务: 多币种钱包 CRUD
- [ ] 资产冻结/解冻接口 (TCC Try-Confirm-Cancel)
- [ ] 充提流水记录

### Phase 3 — 订单与撮合引擎 (Week 5-7)
- [ ] 订单数据模型与分表
- [ ] 订单簿 (ConcurrentSkipListMap)
- [ ] 撮合引擎 (Disruptor + 限价/市价)
- [ ] 下单流程 (TCC 冻结资产 → 撮合 → 成交)
- [ ] 撤单流程

### Phase 4 — 行情与推送 (Week 8-9)
- [ ] WebSocket 连接管理
- [ ] 实时深度/成交推送
- [ ] K 线聚合 (1s/1m/5m/1h)
- [ ] ClickHouse 存储与查询

### Phase 5 — 风控与安全 (Week 10-11)
- [ ] 频率限制 (令牌桶 + Redis)
- [ ] 风控规则引擎
- [ ] API 签名校验
- [ ] 异常交易检测

### Phase 6 — 部署与监控 (Week 12)
- [ ] Docker 容器化
- [ ] K8s 部署配置
- [ ] Prometheus + Grafana 监控
- [ ] 灰度发布策略
- [ ] 压力测试与调优

---

## 九、关键接口定义

### 9.1 下单接口 (REST)

```
POST /api/v1/order
Headers:
  X-API-KEY: {api_key}
  X-SIGNATURE: {HMAC-SHA256(body + timestamp)}
  X-TIMESTAMP: {unix_timestamp_ms}

Body:
{
  "symbol": "BTCUSDT",
  "side": "BUY",            // BUY / SELL
  "type": "LIMIT",          // LIMIT / MARKET
  "price": "65000.00",
  "quantity": "0.01",
  "timeInForce": "GTC"      // GTC / IOC / FOK
}

Response:
{
  "orderId": 123456789,
  "symbol": "BTCUSDT",
  "status": "NEW",
  "executedQty": "0",
  "cummulativeQuoteQty": "0"
}
```

### 9.2 gRPC 资产冻结接口 (Protobuf)

```protobuf
service AssetService {
  rpc Freeze(FreezeRequest) returns (FreezeResponse);
  rpc Confirm(ConfirmRequest) returns (ConfirmResponse);
  rpc Cancel(CancelRequest) returns (CancelResponse);
}

message FreezeRequest {
  int64 user_id = 1;
  string currency = 2;
  string amount = 3;       // 使用字符串避免精度丢失
  int64 order_id = 4;
}
```

### 9.3 WebSocket 行情订阅

```
// 客户端请求
{
  "method": "SUBSCRIBE",
  "params": ["btcusdt@depth", "btcusdt@trade", "btcusdt@kline_1m"],
  "id": 1
}

// 服务端推送: 深度增量
{
  "stream": "btcusdt@depth",
  "data": {
    "lastUpdateId": 123456,
    "bids": [["65000.00", "0.5"], ["64999.00", "1.2"]],
    "asks": [["65001.00", "0.3"], ["65002.00", "0.8"]]
  }
}
```

---

*文档版本: v1.0 | 更新日期: 2026-07-05*