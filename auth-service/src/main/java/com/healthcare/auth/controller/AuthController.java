package com.healthcare.auth.controller;

import com.healthcare.auth.service.JwtService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
public class AuthController {

    private final JwtService jwtService;

    public AuthController(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public Map<String, String> login(
            @RequestBody Map<String, String> request) {

        String username = request.get("username");
        String password = request.get("password");

        if ("admin".equals(username) &&
            "1234".equals(password)) {

            String token = jwtService.generateToken(username);

            return Map.of(
                "token", token,
                "message", "Login successful"
            );
        }

        return Map.of("error", "Invalid credentials");
    }
}
