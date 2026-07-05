package com.binance.common.core;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 成交记录模型
 */
public class Trade implements Serializable {

    private Long tradeId;
    private String symbol;
    private BigDecimal price;
    private BigDecimal quantity;
    private BigDecimal quoteQuantity;
    private Long buyerOrderId;
    private Long sellerOrderId;
    private boolean buyerMaker;
    private LocalDateTime tradeTime;

    public Trade() {}

    public Trade(Long tradeId, String symbol, BigDecimal price, BigDecimal quantity,
                 Long buyerOrderId, Long sellerOrderId, boolean buyerMaker) {
        this.tradeId = tradeId;
        this.symbol = symbol;
        this.price = price;
        this.quantity = quantity;
        this.quoteQuantity = price.multiply(quantity);
        this.buyerOrderId = buyerOrderId;
        this.sellerOrderId = sellerOrderId;
        this.buyerMaker = buyerMaker;
        this.tradeTime = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getTradeId() { return tradeId; }
    public void setTradeId(Long tradeId) { this.tradeId = tradeId; }
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    public BigDecimal getQuoteQuantity() { return quoteQuantity; }
    public void setQuoteQuantity(BigDecimal quoteQuantity) { this.quoteQuantity = quoteQuantity; }
    public Long getBuyerOrderId() { return buyerOrderId; }
    public void setBuyerOrderId(Long buyerOrderId) { this.buyerOrderId = buyerOrderId; }
    public Long getSellerOrderId() { return sellerOrderId; }
    public void setSellerOrderId(Long sellerOrderId) { this.sellerOrderId = sellerOrderId; }
    public boolean isBuyerMaker() { return buyerMaker; }
    public void setBuyerMaker(boolean buyerMaker) { this.buyerMaker = buyerMaker; }
    public LocalDateTime getTradeTime() { return tradeTime; }
    public void setTradeTime(LocalDateTime tradeTime) { this.tradeTime = tradeTime; }
}