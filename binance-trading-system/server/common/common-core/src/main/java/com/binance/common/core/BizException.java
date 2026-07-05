package com.binance.common.core;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 通用异常类
 */
public class BizException extends RuntimeException {

    private final int code;
    private final String message;

    public BizException(int code, String message) {
        super(message);
        this.code = code;
        this.message = message;
    }

    public int getCode() { return code; }
    @Override
    public String getMessage() { return message; }

    // 常用错误码
    public static final int INSUFFICIENT_BALANCE = 1001;
    public static final int ORDER_NOT_FOUND = 2001;
    public static final int INVALID_ORDER = 2002;
    public static final int RATE_LIMIT_EXCEEDED = 3001;
    public static final int RISK_BLOCKED = 3002;
    public static final int AUTH_FAILED = 4001;
    public static final int INTERNAL_ERROR = 5000;

    public static BizException insufficientBalance(String currency) {
        return new BizException(INSUFFICIENT_BALANCE, "Insufficient balance for " + currency);
    }

    public static BizException orderNotFound(Long orderId) {
        return new BizException(ORDER_NOT_FOUND, "Order not found: " + orderId);
    }

    public static BizException rateLimitExceeded() {
        return new BizException(RATE_LIMIT_EXCEEDED, "Rate limit exceeded");
    }

    public static BizException riskBlocked(String reason) {
        return new BizException(RISK_BLOCKED, "Order blocked by risk control: " + reason);
    }
}