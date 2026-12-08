package com.example.kimatuapi.exception;

public class DuplicateUsernameException extends RuntimeException {
    public DuplicateUsernameException(String username) {
        super("そのユーザー名は既に使われています: " + username);
    }
}
