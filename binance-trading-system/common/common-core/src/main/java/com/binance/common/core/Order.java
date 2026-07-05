package com.binance.common.core;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 订单领域模型
 */
public class Order implements Serializable {

    private Long id;
    private Long userId;
    private String symbol;
    private OrderSide side;
    private OrderType type;
    private OrderStatus status;
    private BigDecimal price;
    private BigDecimal quantity;
    private BigDecimal executedQuantity;
    private BigDecimal cummulativeQuoteQty;
    private String timeInForce;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public enum OrderSide { BUY, SELL }
    public enum OrderType { LIMIT, MARKET }
    public enum OrderStatus { NEW, PARTIALLY_FILLED, FILLED, CANCELED, REJECTED }

    public Order() {}

    public Order(Long id, Long userId, String symbol, OrderSide side, OrderType type,
                 BigDecimal price, BigDecimal quantity, String timeInForce) {
        this.id = id;
        this.userId = userId;
        this.symbol = symbol;
        this.side = side;
        this.type = type;
        this.price = price;
        this.quantity = quantity;
        this.executedQuantity = BigDecimal.ZERO;
        this.cummulativeQuoteQty = BigDecimal.ZERO;
        this.timeInForce = timeInForce;
        this.status = OrderStatus.NEW;
        this.createdAt = LocalDateTime.now();
    }

    public BigDecimal getRemainingQuantity() {
        return quantity.subtract(executedQuantity);
    }

    public boolean isFilled() {
        return executedQuantity.compareTo(quantity) >= 0;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }
    public OrderSide getSide() { return side; }
    public void setSide(OrderSide side) { this.side = side; }
    public OrderType getType() { return type; }
    public void setType(OrderType type) { this.type = type; }
    public OrderStatus getStatus() { return status; }
    public void setStatus(OrderStatus status) { this.status = status; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    public BigDecimal getExecutedQuantity() { return executedQuantity; }
    public void setExecutedQuantity(BigDecimal executedQuantity) { this.executedQuantity = executedQuantity; }
    public BigDecimal getCummulativeQuoteQty() { return cummulativeQuoteQty; }
    public void setCummulativeQuoteQty(BigDecimal cummulativeQuoteQty) { this.cummulativeQuoteQty = cummulativeQuoteQty; }
    public String getTimeInForce() { return timeInForce; }
    public void setTimeInForce(String timeInForce) { this.timeInForce = timeInForce; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}