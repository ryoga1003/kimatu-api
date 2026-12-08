package com.example.kimatuapi.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class SubscriptionRequest {
    private String serviceName;
    private Integer amount;
    private String billingCycle;
    private LocalDate nextBillingDate;
    private String category;
    private String memo;
}
