package com.example.kimatuapi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class SubscriptionSummary {
    private int count;
    private long monthlyTotal;   // 年払いは÷12して月額に揃えた合計
    private long yearlyTotal;    // 月払いは×12して年額に揃えた合計
}
