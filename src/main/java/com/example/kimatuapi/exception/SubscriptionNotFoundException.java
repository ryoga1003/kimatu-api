package com.example.kimatuapi.exception;

public class SubscriptionNotFoundException extends RuntimeException {
    public SubscriptionNotFoundException(long id) {
        super("指定されたサブスクが見つかりません: " + id);
    }
}
