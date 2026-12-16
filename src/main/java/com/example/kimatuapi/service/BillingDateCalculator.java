package com.example.kimatuapi.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * 次回更新日を計算する。
 * 最初の更新日は登録日から「支払い間隔」か月後。
 * 以降は登録日から「間隔 × k か月後」を毎回計算する（前回の日付から足さない）。
 * 今日より前の日付は、今日以降になるまで次へ進める。
 */
public final class BillingDateCalculator {

    private BillingDateCalculator() {
    }

    public static LocalDate nextBillingDate(LocalDate startDate, int billingMonths, LocalDate today) {
        // 経過月数から、確認を始める k を求めて無駄な計算を省く（k は最低 1）
        long elapsed = ChronoUnit.MONTHS.between(startDate, today);
        long k = Math.max(1, elapsed / billingMonths);

        while (true) {
            LocalDate candidate = startDate.plusMonths(k * billingMonths);
            if (!candidate.isBefore(today)) {
                return candidate;
            }
            k++;
        }
    }
}