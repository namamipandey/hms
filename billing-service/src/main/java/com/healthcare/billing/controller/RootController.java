package com.healthcare.billing.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Root landing controller — returns service info at GET /
 * so the Whitelabel 404 is replaced with a useful JSON response.
 */
@RestController
public class RootController {

    @GetMapping("/")
    public Map<String, Object> home() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("service", "Billing Service");
        info.put("status", "UP");
        info.put("port", 8084);
        info.put("timestamp", LocalDateTime.now().toString());
        info.put("endpoints", List.of(
                Map.of("method", "GET",  "path", "/api/billing",              "description", "List all invoices"),
                Map.of("method", "GET",  "path", "/api/billing/{id}",         "description", "Get invoice by ID"),
                Map.of("method", "GET",  "path", "/api/billing/patient/{id}", "description", "Invoices for a patient"),
                Map.of("method", "POST", "path", "/api/billing",              "description", "Create a new invoice")
        ));
        info.put("database", Map.of(
                "console", "/h2-console",
                "jdbcUrl", "jdbc:h2:mem:billingdb"
        ));
        return info;
    }
}
