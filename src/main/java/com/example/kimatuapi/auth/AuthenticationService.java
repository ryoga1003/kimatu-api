package com.example.kimatuapi.auth;

import com.example.kimatuapi.dto.LoginRequest;
import com.example.kimatuapi.dto.LoginResponse;
import com.example.kimatuapi.dto.RegisterRequest;
import com.example.kimatuapi.exception.DuplicateUsernameException;
import com.example.kimatuapi.exception.InvalidRequestException;
import com.example.kimatuapi.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthenticationService(AuthenticationManager authenticationManager, JwtService jwtService,
                                 UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public LoginResponse login(LoginRequest request) {
        if (isBlank(request.getUsername())) {
            throw new InvalidRequestException("ユーザー名を入力してください");
        }
        if (isBlank(request.getPassword())) {
            throw new InvalidRequestException("パスワードを入力してください");
        }

        // 認証に失敗すると BadCredentialsException が投げられ、GlobalExceptionHandler で 401 になる
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        return new LoginResponse(jwtService.generateToken(request.getUsername()));
    }

    public LoginResponse register(RegisterRequest request) {
        String username = request.getUsername() == null ? "" : request.getUsername().trim();
        String password = request.getPassword() == null ? "" : request.getPassword();

        if (username.length() < 3 || username.length() > 50) {
            throw new InvalidRequestException("ユーザー名は3〜50文字で入力してください");
        }
        if (password.length() < 8 || password.length() > 72) {
            throw new InvalidRequestException("パスワードは8〜72文字で入力してください");
        }
        if (userRepository.selectUserByUsername(username) != null) {
            throw new DuplicateUsernameException(username);
        }

        userRepository.insertUser(username, passwordEncoder.encode(password));
        return new LoginResponse(jwtService.generateToken(username));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
