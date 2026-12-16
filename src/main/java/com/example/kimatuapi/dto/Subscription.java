package com.example.kimatuapi.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class Subscription {
    private long id;
    private long userId;
    private String serviceName;
    private int amount;
    private int billingMonths;
    private LocalDate startDate;
    private String category;
    private String memo;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // DBには保存しない（基準日と間隔から計算した結果）
    private LocalDate nextBillingDate;
}