package com.example.kimatuapi.service;

import com.example.kimatuapi.dto.Subscription;
import com.example.kimatuapi.dto.SubscriptionRequest;
import com.example.kimatuapi.dto.SubscriptionSummary;
import com.example.kimatuapi.exception.InvalidRequestException;
import com.example.kimatuapi.exception.SubscriptionNotFoundException;
import com.example.kimatuapi.repository.SubscriptionRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class SubscriptionService {

    private static final int MAX_AMOUNT = 10_000_000;
    private static final int MAX_MONTHS = 60;

    private final SubscriptionRepository subscriptionRepository;

    public SubscriptionService(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    // 次回更新日が近い順に並べて返す
    public List<Subscription> findAll(long userId) {
        LocalDate today = LocalDate.now();
        List<Subscription> list = new ArrayList<>(subscriptionRepository.findAllByUserId(userId));
        for (Subscription s : list) {
            s.setNextBillingDate(calculateNext(s, today));
        }
        list.sort(Comparator.comparing(Subscription::getNextBillingDate)
                .thenComparingLong(Subscription::getId));
        return list;
    }

    public Subscription findById(long userId, long id) {
        Subscription subscription = subscriptionRepository.findByIdAndUserId(id, userId);
        if (subscription == null) {
            throw new SubscriptionNotFoundException(id);
        }
        subscription.setNextBillingDate(calculateNext(subscription, LocalDate.now()));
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

    // 月額換算・年額換算の集計（支払い間隔で割って月額に揃える）
    public SubscriptionSummary summary(long userId) {
        List<Subscription> list = findAll(userId);

        double monthlyTotal = 0;
        for (Subscription s : list) {
            monthlyTotal += (double) s.getAmount() / s.getBillingMonths();
        }

        return new SubscriptionSummary(list.size(), Math.round(monthlyTotal), Math.round(monthlyTotal * 12));
    }

    private LocalDate calculateNext(Subscription s, LocalDate today) {
        return BillingDateCalculator.nextBillingDate(s.getStartDate(), s.getBillingMonths(), today);
    }

    private Subscription toEntity(SubscriptionRequest request) {
        Subscription subscription = new Subscription();
        subscription.setServiceName(request.getServiceName().trim());
        subscription.setAmount(request.getAmount());
        subscription.setBillingMonths(request.getBillingMonths());
        subscription.setStartDate(request.getStartDate());
        subscription.setCategory(blankToNull(request.getCategory()));
        subscription.setMemo(blankToNull(request.getMemo()));
        return subscription;
    }

    private void validate(SubscriptionRequest request) {
        if (isBlank(request.getServiceName())) {
            throw new InvalidRequestException("サービス名を入力してください");
        }
        if (request.getServiceName().trim().length() > 100) {
            throw new InvalidRequestException("サービス名は100文字以内で入力してください");
        }
        if (request.getAmount() == null || request.getAmount() < 0 || request.getAmount() > MAX_AMOUNT) {
            throw new InvalidRequestException("金額は0〜10,000,000円の範囲で入力してください");
        }
        if (request.getBillingMonths() == null
                || request.getBillingMonths() < 1 || request.getBillingMonths() > MAX_MONTHS) {
            throw new InvalidRequestException("支払い間隔は1〜60か月で入力してください");
        }
        if (request.getStartDate() == null) {
            throw new InvalidRequestException("基準日（登録日）を入力してください");
        }
        if (request.getCategory() != null && request.getCategory().length() > 50) {
            throw new InvalidRequestException("カテゴリは50文字以内で入力してください");
        }
        if (request.getMemo() != null && request.getMemo().length() > 500) {
            throw new InvalidRequestException("メモは500文字以内で入力してください");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String blankToNull(String value) {
        return isBlank(value) ? null : value.trim();
    }
}