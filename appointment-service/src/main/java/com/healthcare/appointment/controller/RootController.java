package com.healthcare.appointment.controller;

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
        info.put("service", "Appointment Service");
        info.put("status", "UP");
        info.put("port", 8082);
        info.put("timestamp", LocalDateTime.now().toString());
        info.put("endpoints", List.of(
                Map.of("method", "GET",  "path", "/api/appointments",                          "description", "List all appointments"),
                Map.of("method", "GET",  "path", "/api/appointments/{id}",                     "description", "Get appointment by ID"),
                Map.of("method", "GET",  "path", "/api/appointments/by-month?year=&month=",    "description", "Appointments by month"),
                Map.of("method", "GET",  "path", "/api/appointments/by-date?date=",             "description", "Appointments by date"),
                Map.of("method", "GET",  "path", "/api/appointments/patient/{patientId}",      "description", "Appointments for a patient"),
                Map.of("method", "POST", "path", "/api/appointments",                          "description", "Create a new appointment")
        ));
        info.put("database", Map.of(
                "console", "/h2-console",
                "jdbcUrl", "jdbc:h2:mem:appointmentdb"
        ));
        return info;
    }
}
