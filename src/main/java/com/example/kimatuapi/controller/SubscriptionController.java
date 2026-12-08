package com.example.kimatuapi.controller;

import com.example.kimatuapi.dto.Subscription;
import com.example.kimatuapi.dto.SubscriptionRequest;
import com.example.kimatuapi.dto.SubscriptionSummary;
import com.example.kimatuapi.security.CustomUserDetails;
import com.example.kimatuapi.service.SubscriptionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @GetMapping
    public List<Subscription> findAll(@AuthenticationPrincipal CustomUserDetails user) {
        return subscriptionService.findAll(user.getUserId());
    }

    @GetMapping("/summary")
    public SubscriptionSummary summary(@AuthenticationPrincipal CustomUserDetails user) {
        return subscriptionService.summary(user.getUserId());
    }

    @GetMapping("/{id}")
    public Subscription findById(@PathVariable("id") long id,
                                 @AuthenticationPrincipal CustomUserDetails user) {
        return subscriptionService.findById(user.getUserId(), id);
    }

    @PostMapping
    public ResponseEntity<Subscription> create(@RequestBody SubscriptionRequest request,
                                               @AuthenticationPrincipal CustomUserDetails user) {
        Subscription created = subscriptionService.create(user.getUserId(), request);
        return ResponseEntity.created(URI.create("/api/subscriptions/" + created.getId())).body(created);
    }

    @PutMapping("/{id}")
    public Subscription update(@PathVariable("id") long id,
                               @RequestBody SubscriptionRequest request,
                               @AuthenticationPrincipal CustomUserDetails user) {
        return subscriptionService.update(user.getUserId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") long id,
                                       @AuthenticationPrincipal CustomUserDetails user) {
        subscriptionService.delete(user.getUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
