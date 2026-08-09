package com.healthcare.gateway.controller;

import com.healthcare.gateway.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

/**
 * Authentication controller — handles login and returns a JWT.
 * For Phase 4 we use in-memory credentials. A real DB-backed
 * UserDetailsService can replace this later.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtUtil jwtUtil;

    // In-memory credentials for Phase 4
    private static final String ADMIN_USER = "admin";
    private static final String ADMIN_PASS = "admin123";
    private static final String DOCTOR_USER = "doctor@hospital.com";
    private static final String DOCTOR_PASS = "doctor123";

    public AuthController(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<Map<String, Object>>> login(@RequestBody Map<String, String> credentials) {
        String username = credentials.getOrDefault("username", credentials.get("email"));
        String password = credentials.get("password");

        if (isValidCredentials(username, password)) {
            String role = username.equals(ADMIN_USER) ? "ADMIN" : "DOCTOR";
            String displayName = username.equals(ADMIN_USER) ? "Administrator" : "Dr. Sarah Johnson";
            String token = jwtUtil.generateToken(username, Map.of("role", role));

            return Mono.just(ResponseEntity.ok(Map.of(
                    "token", token,
                    "username", username,
                    "role", role,
                    "displayName", displayName,
                    "message", "Login successful"
            )));
        }

        return Mono.just(ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "Invalid credentials")));
    }

    private boolean isValidCredentials(String username, String password) {
        if (username == null || password == null) return false;
        return (username.equals(ADMIN_USER) && password.equals(ADMIN_PASS))
                || (username.equals(DOCTOR_USER) && password.equals(DOCTOR_PASS));
    }
}
