package com.binance.common.core;

import java.math.BigDecimal;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicReference;

/**
 * 订单簿中同一价格档位的订单队列 (FIFO 时间优先)
 */
public class OrderQueue {

    private final ConcurrentLinkedDeque<Order> orders = new ConcurrentLinkedDeque<>();
    private final AtomicReference<BigDecimal> totalVolume = new AtomicReference<>(BigDecimal.ZERO);

    public void add(Order order) {
        orders.addLast(order);
        totalVolume.accumulateAndGet(order.getRemainingQuantity(), BigDecimal::add);
    }

    public Order peek() {
        return orders.peekFirst();
    }

    public Order poll() {
        Order order = orders.pollFirst();
        if (order != null) {
            totalVolume.accumulateAndGet(order.getRemainingQuantity(), BigDecimal::subtract);
        }
        return order;
    }

    public boolean isEmpty() {
        return orders.isEmpty();
    }

    public BigDecimal getTotalVolume() {
        return totalVolume.get();
    }

    public int size() {
        return orders.size();
    }

    public boolean remove(Order order) {
        boolean removed = orders.remove(order);
        if (removed) {
            totalVolume.accumulateAndGet(order.getRemainingQuantity(), BigDecimal::subtract);
        }
        return removed;
    }
}