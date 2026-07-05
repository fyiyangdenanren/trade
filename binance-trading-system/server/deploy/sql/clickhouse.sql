-- ClickHouse K线表初始化脚本
CREATE DATABASE IF NOT EXISTS binance_market;

CREATE TABLE IF NOT EXISTS binance_market.t_kline (
    symbol          String,
    interval        String COMMENT '1s, 1m, 5m, 15m, 1h, 4h, 1d',
    open_time       DateTime64(3),
    close_time      DateTime64(3),
    open            Decimal(36,18),
    high            Decimal(36,18),
    low             Decimal(36,18),
    close           Decimal(36,18),
    volume          Decimal(36,18),
    quote_volume    Decimal(36,18),
    trades          UInt32
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(open_time)
ORDER BY (symbol, interval, open_time)
TTL open_time + INTERVAL 365 DAY;