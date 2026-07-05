package com.binance.order.match;

import com.binance.common.core.Order;
import com.binance.common.core.Trade;
import com.binance.order.book.OrderBook;
import com.lmax.disruptor.*;
import com.lmax.disruptor.dsl.Disruptor;
import com.lmax.disruptor.dsl.ProducerType;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/**
 * 撮合引擎 — 基于 Disruptor 无锁队列实现高性能撮合
 * 每个交易对有独立的订单簿和 Disruptor RingBuffer
 */
public class MatchEngine {

    private final Map<String, OrderBook> orderBooks = new ConcurrentHashMap<>();
    private final Disruptor<MatchEvent> disruptor;
    private final RingBuffer<MatchEvent> ringBuffer;

    private Consumer<Trade> tradeConsumer;
    private Consumer<Order> orderUpdateConsumer;

    public MatchEngine() {
        this.disruptor = new Disruptor<>(
                MatchEvent::new,
                1024 * 1024,                    // RingBuffer 大小: 1M
                Executors.defaultThreadFactory(),
                ProducerType.MULTI,
                new BusySpinWaitStrategy()       // 低延迟策略
        );

        disruptor.handleEventsWith(this::handleMatchEvent);
        this.ringBuffer = disruptor.start();
    }

    /**
     * 提交订单到撮合引擎
     */
    public void submitOrder(Order order) {
        long sequence = ringBuffer.next();
        try {
            MatchEvent event = ringBuffer.get(sequence);
            event.setOrder(order);
        } finally {
            ringBuffer.publish(sequence);
        }
    }

    /**
     * 处理撮合事件 (Disruptor EventHandler)
     */
    private void handleMatchEvent(MatchEvent event, long sequence, boolean endOfBatch) {
        Order order = event.getOrder();
        OrderBook orderBook = orderBooks.computeIfAbsent(
                order.getSymbol().toLowerCase(), OrderBook::new);

        // 限价单: 先撮合，剩余挂单
        List<Trade> trades = orderBook.match(order);

        // 推送成交结果
        for (Trade trade : trades) {
            if (tradeConsumer != null) {
                tradeConsumer.accept(trade);
            }
        }

        // 如果为市价单且未完全成交，剩余部分取消
        if (order.getType() == Order.OrderType.MARKET && !order.isFilled()) {
            order.setStatus(Order.OrderStatus.CANCELED);
        }

        // 限价单未完全成交: 挂入订单簿
        if (order.getType() == Order.OrderType.LIMIT && !order.isFilled()) {
            orderBook.addOrder(order);
        }

        // 推送订单状态更新
        if (orderUpdateConsumer != null) {
            orderUpdateConsumer.accept(order);
        }
    }

    /**
     * 撤单
     */
    public boolean cancelOrder(String symbol, Long orderId) {
        OrderBook orderBook = orderBooks.get(symbol.toLowerCase());
        if (orderBook == null) {
            return false;
        }
        return orderBook.cancelOrder(orderId);
    }

    /**
     * 获取深度快照
     */
    public OrderBook.DepthSnapshot getDepthSnapshot(String symbol, int depth) {
        OrderBook orderBook = orderBooks.get(symbol.toLowerCase());
        if (orderBook == null) {
            return null;
        }
        return orderBook.getDepthSnapshot(depth);
    }

    /**
     * 获取订单簿 (用于行情服务拉取数据)
     */
    public OrderBook getOrderBook(String symbol) {
        return orderBooks.get(symbol.toLowerCase());
    }

    public void setTradeConsumer(Consumer<Trade> tradeConsumer) {
        this.tradeConsumer = tradeConsumer;
    }

    public void setOrderUpdateConsumer(Consumer<Order> orderUpdateConsumer) {
        this.orderUpdateConsumer = orderUpdateConsumer;
    }

    public void shutdown() {
        disruptor.shutdown();
    }

    /**
     * Disruptor 事件
     */
    public static class MatchEvent {
        private Order order;

        public Order getOrder() { return order; }
        public void setOrder(Order order) { this.order = order; }
    }
}