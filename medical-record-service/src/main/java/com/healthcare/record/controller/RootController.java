package com.healthcare.record.controller;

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
        info.put("service", "Medical Record Service");
        info.put("status", "UP");
        info.put("port", 8083);
        info.put("timestamp", LocalDateTime.now().toString());
        info.put("endpoints", List.of(
                Map.of("method", "GET",    "path", "/api/records",              "description", "List all medical records"),
                Map.of("method", "GET",    "path", "/api/records/{id}",         "description", "Get record by ID"),
                Map.of("method", "GET",    "path", "/api/records/patient/{id}", "description", "Records for a patient"),
                Map.of("method", "POST",   "path", "/api/records",              "description", "Create a new record"),
                Map.of("method", "PUT",    "path", "/api/records/{id}",         "description", "Update record (partial)"),
                Map.of("method", "DELETE", "path", "/api/records/{id}",         "description", "Delete record by ID")
        ));
        info.put("database", Map.of(
                "console", "/h2-console",
                "jdbcUrl", "jdbc:h2:mem:recorddb"
        ));
        return info;
    }
}
