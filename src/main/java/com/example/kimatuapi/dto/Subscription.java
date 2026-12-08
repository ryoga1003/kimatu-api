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
    private String billingCycle;      // MONTHLY / YEARLY
    private LocalDate nextBillingDate;
    private String category;
    private String memo;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
