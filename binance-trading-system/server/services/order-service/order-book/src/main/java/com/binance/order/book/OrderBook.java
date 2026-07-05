package com.binance.order.book;

import com.binance.common.core.Order;
import com.binance.common.core.Trade;

import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.ConcurrentSkipListMap;

/**
 * 订单簿 — 基于 ConcurrentSkipListMap 实现，O(log N) 插入/删除，O(1) 查询最优价格
 * 买单簿按价格从高到低排序，卖单簿按价格从低到高排序
 */
public class OrderBook {

    private final String symbol;

    // 买单簿: 价格从高到低
    private final ConcurrentSkipListMap<BigDecimal, OrderQueue> bids =
            new ConcurrentSkipListMap<>(Comparator.reverseOrder());

    // 卖单簿: 价格从低到高
    private final ConcurrentSkipListMap<BigDecimal, OrderQueue> asks =
            new ConcurrentSkipListMap<>();

    // 订单索引: orderId -> Order (用于快速撤单)
    private final Map<Long, Order> orderIndex = new HashMap<>();

    public OrderBook(String symbol) {
        this.symbol = symbol;
    }

    public String getSymbol() {
        return symbol;
    }

    /**
     * 添加限价单到订单簿
     */
    public void addOrder(Order order) {
        ConcurrentSkipListMap<BigDecimal, OrderQueue> book =
                order.getSide() == Order.OrderSide.BUY ? bids : asks;

        OrderQueue queue = book.computeIfAbsent(order.getPrice(), p -> new OrderQueue());
        queue.add(order);
        orderIndex.put(order.getId(), order);
    }

    /**
     * 撮合一个订单，返回成交列表
     */
    public List<Trade> match(Order takerOrder) {
        List<Trade> trades = new ArrayList<>();
        boolean isBuy = takerOrder.getSide() == Order.OrderSide.BUY;
        ConcurrentSkipListMap<BigDecimal, OrderQueue> oppositeBook = isBuy ? asks : bids;

        while (!takerOrder.isFilled() && !oppositeBook.isEmpty()) {
            // 获取对手方最优价格
            Map.Entry<BigDecimal, OrderQueue> bestEntry = oppositeBook.firstEntry();
            BigDecimal bestPrice = bestEntry.getKey();
            OrderQueue bestQueue = bestEntry.getValue();

            // 限价单: 价格不匹配则停止撮合
            if (takerOrder.getType() == Order.OrderType.LIMIT) {
                boolean priceMatch = isBuy
                        ? takerOrder.getPrice().compareTo(bestPrice) >= 0
                        : takerOrder.getPrice().compareTo(bestPrice) <= 0;
                if (!priceMatch) {
                    break;
                }
            }

            // 遍历该价位上的订单，逐个成交
            while (!takerOrder.isFilled() && !bestQueue.isEmpty()) {
                Order makerOrder = bestQueue.peek();
                if (makerOrder == null) break;

                BigDecimal tradeQty = min(
                        takerOrder.getRemainingQuantity(),
                        makerOrder.getRemainingQuantity()
                );

                // 执行成交
                makerOrder.setExecutedQuantity(
                        makerOrder.getExecutedQuantity().add(tradeQty));
                takerOrder.setExecutedQuantity(
                        takerOrder.getExecutedQuantity().add(tradeQty));

                Trade trade = new Trade(
                        generateTradeId(),
                        symbol,
                        bestPrice,
                        tradeQty,
                        isBuy ? takerOrder.getId() : makerOrder.getId(),
                        isBuy ? makerOrder.getId() : takerOrder.getId(),
                        true
                );
                trades.add(trade);

                // 如果 maker 订单已完全成交，从订单簿移除
                if (makerOrder.isFilled()) {
                    bestQueue.poll();
                    orderIndex.remove(makerOrder.getId());
                    makerOrder.setStatus(Order.OrderStatus.FILLED);
                }
            }

            // 如果该价位已无订单，移除该价位
            if (bestQueue.isEmpty()) {
                oppositeBook.remove(bestPrice);
            }
        }

        // 更新 taker 订单状态
        if (takerOrder.isFilled()) {
            takerOrder.setStatus(Order.OrderStatus.FILLED);
        } else if (!trades.isEmpty()) {
            takerOrder.setStatus(Order.OrderStatus.PARTIALLY_FILLED);
        }

        return trades;
    }

    /**
     * 撤单
     */
    public boolean cancelOrder(Long orderId) {
        Order order = orderIndex.remove(orderId);
        if (order == null) {
            return false;
        }

        ConcurrentSkipListMap<BigDecimal, OrderQueue> book =
                order.getSide() == Order.OrderSide.BUY ? bids : asks;

        OrderQueue queue = book.get(order.getPrice());
        if (queue != null) {
            queue.remove(order);
            if (queue.isEmpty()) {
                book.remove(order.getPrice());
            }
        }

        order.setStatus(Order.OrderStatus.CANCELED);
        return true;
    }

    /**
     * 获取深度快照 (前 depth 档)
     */
    public DepthSnapshot getDepthSnapshot(int depth) {
        List<PriceLevel> bidLevels = new ArrayList<>();
        List<PriceLevel> askLevels = new ArrayList<>();

        int count = 0;
        for (Map.Entry<BigDecimal, OrderQueue> entry : bids.entrySet()) {
            if (count++ >= depth) break;
            bidLevels.add(new PriceLevel(entry.getKey(), entry.getValue().getTotalVolume()));
        }

        count = 0;
        for (Map.Entry<BigDecimal, OrderQueue> entry : asks.entrySet()) {
            if (count++ >= depth) break;
            askLevels.add(new PriceLevel(entry.getKey(), entry.getValue().getTotalVolume()));
        }

        return new DepthSnapshot(symbol, bidLevels, askLevels);
    }

    private static BigDecimal min(BigDecimal a, BigDecimal b) {
        return a.compareTo(b) < 0 ? a : b;
    }

    private static long tradeIdCounter = 0;

    private static synchronized long generateTradeId() {
        return ++tradeIdCounter;
    }

    // 内部类: 价格档位
    public record PriceLevel(BigDecimal price, BigDecimal quantity) {}

    // 内部类: 深度快照
    public record DepthSnapshot(String symbol, List<PriceLevel> bids, List<PriceLevel> asks) {}
}