-- =====================================================
-- 类币安交易系统 — 数据库初始化脚本
-- =====================================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS binance_trade DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE binance_trade;

-- =====================================================
-- 用户相关表
-- =====================================================

-- 用户表 (按 user_id 哈希分表)
CREATE TABLE t_user (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    username        VARCHAR(64) NOT NULL,
    email           VARCHAR(128),
    phone           VARCHAR(32),
    password_hash   VARCHAR(256) NOT NULL,
    api_key         VARCHAR(64),
    secret_key      VARCHAR(256),
    kyc_status      TINYINT DEFAULT 0 COMMENT '0:未认证 1:已认证',
    status          TINYINT DEFAULT 1 COMMENT '0:禁用 1:正常',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_username (username),
    UNIQUE KEY uk_email (email),
    UNIQUE KEY uk_api_key (api_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 资产相关表
-- =====================================================

-- 用户资产表 (按 user_id 哈希分表)
CREATE TABLE t_asset (
    id          BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id     BIGINT NOT NULL,
    currency    VARCHAR(16) NOT NULL COMMENT '币种: BTC, ETH, USDT',
    available   DECIMAL(36,18) NOT NULL DEFAULT 0 COMMENT '可用余额',
    frozen      DECIMAL(36,18) NOT NULL DEFAULT 0 COMMENT '冻结余额',
    version     BIGINT NOT NULL DEFAULT 0 COMMENT 'MVCC 乐观锁版本号',
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_currency (user_id, currency)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 资产流水表
CREATE TABLE t_asset_flow (
    id          BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id     BIGINT NOT NULL,
    currency    VARCHAR(16) NOT NULL,
    type        TINYINT NOT NULL COMMENT '1:充值 2:提现 3:下单冻结 4:成交解冻 5:成交划转',
    amount      DECIMAL(36,18) NOT NULL,
    balance     DECIMAL(36,18) NOT NULL COMMENT '操作后余额',
    ref_id      BIGINT COMMENT '关联业务ID',
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 订单相关表
-- =====================================================

-- 订单表 (按日分区 + symbol 哈希)
CREATE TABLE t_order (
    id              BIGINT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    symbol          VARCHAR(32) NOT NULL,
    side            TINYINT NOT NULL COMMENT '0:BUY 1:SELL',
    type            TINYINT NOT NULL COMMENT '0:LIMIT 1:MARKET',
    price           DECIMAL(36,18),
    quantity        DECIMAL(36,18) NOT NULL,
    executed_qty    DECIMAL(36,18) NOT NULL DEFAULT 0,
    quote_qty       DECIMAL(36,18) NOT NULL DEFAULT 0,
    status          TINYINT NOT NULL COMMENT '0:NEW 1:PARTIAL 2:FILLED 3:CANCELED 4:REJECTED',
    time_in_force   VARCHAR(8) DEFAULT 'GTC' COMMENT 'GTC/IOC/FOK',
    created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    INDEX idx_user_id (user_id),
    INDEX idx_symbol_status (symbol, status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 成交记录表
CREATE TABLE t_trade (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    trade_id        BIGINT NOT NULL,
    symbol          VARCHAR(32) NOT NULL,
    price           DECIMAL(36,18) NOT NULL,
    quantity        DECIMAL(36,18) NOT NULL,
    quote_quantity  DECIMAL(36,18) NOT NULL,
    buyer_order_id  BIGINT NOT NULL,
    seller_order_id BIGINT NOT NULL,
    buyer_user_id   BIGINT NOT NULL,
    seller_user_id  BIGINT NOT NULL,
    buyer_maker     TINYINT NOT NULL,
    trade_time      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX idx_symbol (symbol),
    INDEX idx_trade_time (trade_time),
    INDEX idx_buyer (buyer_user_id),
    INDEX idx_seller (seller_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 分布式事务消息表
-- =====================================================

CREATE TABLE t_tx_message (
    id          BIGINT PRIMARY KEY AUTO_INCREMENT,
    topic       VARCHAR(64) NOT NULL,
    message_key VARCHAR(128) NOT NULL,
    payload     TEXT NOT NULL,
    status      TINYINT NOT NULL DEFAULT 0 COMMENT '0:待发送 1:已发送 2:已消费',
    retry_count INT DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 交易对配置表
-- =====================================================

CREATE TABLE t_symbol (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    symbol          VARCHAR(32) NOT NULL,
    base_currency   VARCHAR(16) NOT NULL,
    quote_currency  VARCHAR(16) NOT NULL,
    price_precision INT NOT NULL DEFAULT 8,
    qty_precision   INT NOT NULL DEFAULT 8,
    min_qty         DECIMAL(36,18) NOT NULL DEFAULT 0,
    min_notional    DECIMAL(36,18) NOT NULL DEFAULT 0,
    status          TINYINT DEFAULT 1 COMMENT '0:下架 1:上架',
    UNIQUE KEY uk_symbol (symbol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 初始化默认交易对
INSERT INTO t_symbol (symbol, base_currency, quote_currency, price_precision, qty_precision, min_qty, min_notional) VALUES
('BTCUSDT', 'BTC', 'USDT', 2, 5, 0.00001, 10),
('ETHUSDT', 'ETH', 'USDT', 2, 4, 0.0001, 10),
('BNBUSDT', 'BNB', 'USDT', 2, 3, 0.001, 10);