package com.healthcare.patient.controller;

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
        info.put("service", "Patient Service");
        info.put("status", "UP");
        info.put("port", 8081);
        info.put("timestamp", LocalDateTime.now().toString());
        info.put("endpoints", List.of(
                Map.of("method", "GET",    "path", "/api/patients",       "description", "List all patients"),
                Map.of("method", "GET",    "path", "/api/patients/{id}",  "description", "Get patient by ID"),
                Map.of("method", "POST",   "path", "/api/patients",       "description", "Create a new patient"),
                Map.of("method", "PUT",    "path", "/api/patients/{id}",  "description", "Update patient (partial)"),
                Map.of("method", "DELETE", "path", "/api/patients/{id}",  "description", "Delete patient by ID")
        ));
        info.put("database", Map.of(
                "console", "/h2-console",
                "jdbcUrl", "jdbc:h2:mem:patientdb"
        ));
        return info;
    }
}
