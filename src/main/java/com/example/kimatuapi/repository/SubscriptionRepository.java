package com.example.kimatuapi.repository;

import com.example.kimatuapi.dto.Subscription;
import com.example.kimatuapi.mapper.SubscriptionMapper;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class SubscriptionRepository {

    private final SubscriptionMapper subscriptionMapper;

    public SubscriptionRepository(SubscriptionMapper subscriptionMapper) {
        this.subscriptionMapper = subscriptionMapper;
    }

    public List<Subscription> findAllByUserId(long userId) {
        return subscriptionMapper.findAllByUserId(userId);
    }

    public Subscription findByIdAndUserId(long id, long userId) {
        return subscriptionMapper.findByIdAndUserId(id, userId);
    }

    public void insert(Subscription subscription) {
        subscriptionMapper.insert(subscription);
    }

    public boolean update(Subscription subscription) {
        return subscriptionMapper.update(subscription) == 1;
    }

    public boolean delete(long id, long userId) {
        return subscriptionMapper.delete(id, userId) == 1;
    }
}
