package com.binance.common.core;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 用户资产模型
 */
public class Asset {

    private Long id;
    private Long userId;
    private String currency;
    private BigDecimal available;
    private BigDecimal frozen;
    private Long version;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Asset() {}

    public Asset(Long userId, String currency, BigDecimal available) {
        this.userId = userId;
        this.currency = currency;
        this.available = available;
        this.frozen = BigDecimal.ZERO;
        this.version = 0L;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public BigDecimal getAvailable() { return available; }
    public void setAvailable(BigDecimal available) { this.available = available; }
    public BigDecimal getFrozen() { return frozen; }
    public void setFrozen(BigDecimal frozen) { this.frozen = frozen; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}