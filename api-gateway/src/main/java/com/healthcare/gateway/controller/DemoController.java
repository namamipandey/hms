package com.healthcare.gateway.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

/**
 * Demo/health-check controller — verifies JWT protection is working.
 * This endpoint IS protected by JWT (no special permit in AuthFilter).
 * Equivalent of teacher's DemoController with GET /api/click.
 */
@RestController
@RequestMapping("/api")
public class DemoController {

    @GetMapping("/health")
    public Mono<String> health() {
        return Mono.just("HMS API Gateway is running - JWT is valid!");
    }
}
