package com.example.kimatuapi.service;

import com.example.kimatuapi.dto.Subscription;
import com.example.kimatuapi.dto.SubscriptionRequest;
import com.example.kimatuapi.dto.SubscriptionSummary;
import com.example.kimatuapi.exception.InvalidRequestException;
import com.example.kimatuapi.exception.SubscriptionNotFoundException;
import com.example.kimatuapi.repository.SubscriptionRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class SubscriptionService {

    private static final Set<String> BILLING_CYCLES = Set.of("MONTHLY", "YEARLY");
    private static final int MAX_AMOUNT = 10_000_000;

    private final SubscriptionRepository subscriptionRepository;

    public SubscriptionService(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    public List<Subscription> findAll(long userId) {
        return subscriptionRepository.findAllByUserId(userId);
    }

    public Subscription findById(long userId, long id) {
        Subscription subscription = subscriptionRepository.findByIdAndUserId(id, userId);
        if (subscription == null) {
            throw new SubscriptionNotFoundException(id);
        }
        return subscription;
    }

    public Subscription create(long userId, SubscriptionRequest request) {
        validate(request);
        Subscription subscription = toEntity(request);
        subscription.setUserId(userId);
        subscriptionRepository.insert(subscription);
        return findById(userId, subscription.getId());
    }

    public Subscription update(long userId, long id, SubscriptionRequest request) {
        validate(request);
        Subscription current = findById(userId, id);

        Subscription subscription = toEntity(request);
        subscription.setId(current.getId());
        subscription.setUserId(userId);
        subscriptionRepository.update(subscription);
        return findById(userId, id);
    }

    public void delete(long userId, long id) {
        if (!subscriptionRepository.delete(id, userId)) {
            throw new SubscriptionNotFoundException(id);
        }
    }

    // 月額換算・年額換算の集計
    public SubscriptionSummary summary(long userId) {
        long monthlySum = 0;
        long yearlySum = 0;
        List<Subscription> subscriptions = findAll(userId);

        for (Subscription s : subscriptions) {
            if ("MONTHLY".equals(s.getBillingCycle())) {
                monthlySum += s.getAmount();
            } else {
                yearlySum += s.getAmount();
            }
        }

        long monthlyTotal = monthlySum + Math.round(yearlySum / 12.0);
        long yearlyTotal = monthlySum * 12 + yearlySum;
        return new SubscriptionSummary(subscriptions.size(), monthlyTotal, yearlyTotal);
    }

    private Subscription toEntity(SubscriptionRequest request) {
        Subscription subscription = new Subscription();
        subscription.setServiceName(request.getServiceName().trim());
        subscription.setAmount(request.getAmount());
        subscription.setBillingCycle(request.getBillingCycle());
        subscription.setNextBillingDate(request.getNextBillingDate());
        subscription.setCategory(blankToNull(request.getCategory()));
        subscription.setMemo(blankToNull(request.getMemo()));
        return subscription;
    }

    private void validate(SubscriptionRequest request) {
        if (request.getServiceName() == null || request.getServiceName().isBlank()) {
            throw new InvalidRequestException("サービス名を入力してください");
        }
        if (request.getServiceName().trim().length() > 100) {
            throw new InvalidRequestException("サービス名は100文字以内で入力してください");
        }
        if (request.getAmount() == null || request.getAmount() < 0 || request.getAmount() > MAX_AMOUNT) {
            throw new InvalidRequestException("金額は0〜10,000,000円の範囲で入力してください");
        }
        if (request.getBillingCycle() == null || !BILLING_CYCLES.contains(request.getBillingCycle())) {
            throw new InvalidRequestException("支払いサイクルが不正です");
        }
        if (request.getNextBillingDate() == null) {
            throw new InvalidRequestException("次回更新日を入力してください");
        }
        if (request.getCategory() != null && request.getCategory().length() > 50) {
            throw new InvalidRequestException("カテゴリは50文字以内で入力してください");
        }
        if (request.getMemo() != null && request.getMemo().length() > 500) {
            throw new InvalidRequestException("メモは500文字以内で入力してください");
        }
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
