package com.example.kimatuapi.controller;

import com.example.kimatuapi.auth.AuthenticationService;
import com.example.kimatuapi.dto.LoginRequest;
import com.example.kimatuapi.dto.LoginResponse;
import com.example.kimatuapi.dto.RegisterRequest;
import com.example.kimatuapi.security.CustomUserDetails;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationService authenticationService;

    public AuthController(AuthenticationService authenticationService) {
        this.authenticationService = authenticationService;
    }

    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest request) {
        return authenticationService.login(request);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse register(@RequestBody RegisterRequest request) {
        return authenticationService.register(request);
    }

    // 現在ログイン中のユーザー情報（トークンの検証にも使える）
    @GetMapping("/me")
    public Map<String, String> me(@AuthenticationPrincipal CustomUserDetails user) {
        return Map.of("username", user.getUsername());
    }
}
