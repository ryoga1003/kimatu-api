package com.example.kimatuapi.exception.handler;

import com.example.kimatuapi.exception.DuplicateUsernameException;
import com.example.kimatuapi.exception.InvalidRequestException;
import com.example.kimatuapi.exception.SubscriptionNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.apache.ibatis.exceptions.PersistenceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;

import java.util.Map;

// すべてのエラーを { "error": "...", "message": "..." } の形で返す
@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);


    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<Map<String, String>> handleInvalidRequest(InvalidRequestException e) {
        return error(HttpStatus.BAD_REQUEST, "InvalidRequest", e.getMessage());
    }

    @ExceptionHandler(DuplicateUsernameException.class)
    public ResponseEntity<Map<String, String>> handleDuplicateUsername(DuplicateUsernameException e) {
        return error(HttpStatus.CONFLICT, "DuplicateUsername", "そのユーザー名は既に使われています");
    }

    @ExceptionHandler(SubscriptionNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(SubscriptionNotFoundException e) {
        return error(HttpStatus.NOT_FOUND, "NotFound", e.getMessage());
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, String>> handleBadCredentials(BadCredentialsException e) {
        return error(HttpStatus.UNAUTHORIZED, "BadCredentials", "ユーザー名またはパスワードが正しくありません");
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of("error", code, "message", message));
    }

    @ExceptionHandler({DataAccessException.class, PersistenceException.class})
    public ResponseEntity<Map<String, String>> handleDatabase(RuntimeException e) {
        log.error("データベースエラー", e);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "DatabaseError",
                "サーバーでエラーが発生しました。しばらくしてから再度お試しください");
    }
}
