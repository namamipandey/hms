package com.healthcare.gateway.controller;

import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Gateway home controller — lists all registered microservices
 * pulled live from Eureka via DiscoveryClient.
 *
 * Visiting http://localhost:9000/ now returns a JSON dashboard
 * instead of the Whitelabel 404 error page.
 */
@RestController
public class GatewayHomeController {

    private final DiscoveryClient discoveryClient;

    public GatewayHomeController(DiscoveryClient discoveryClient) {
        this.discoveryClient = discoveryClient;
    }

    @GetMapping("/")
    public Mono<Map<String, Object>> home() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("service", "Healthcare HMS — API Gateway");
        info.put("status", "UP");
        info.put("port", 9000);
        info.put("timestamp", LocalDateTime.now().toString());

        // Collect live service info from Eureka
        List<Map<String, Object>> services = discoveryClient.getServices().stream()
                .map(serviceId -> {
                    List<ServiceInstance> instances = discoveryClient.getInstances(serviceId);
                    Map<String, Object> svc = new LinkedHashMap<>();
                    svc.put("serviceId", serviceId.toUpperCase());
                    svc.put("instanceCount", instances.size());
                    svc.put("instances", instances.stream()
                            .map(inst -> Map.of(
                                    "host", inst.getHost(),
                                    "port", inst.getPort(),
                                    "uri", inst.getUri().toString()
                            ))
                            .collect(Collectors.toList()));
                    return svc;
                })
                .collect(Collectors.toList());

        info.put("registeredServices", services);

        info.put("gatewayRoutes", List.of(
                Map.of("path", "/api/patients/**",      "target", "PATIENT-SERVICE",        "description", "Patient CRUD operations"),
                Map.of("path", "/api/appointments/**",  "target", "APPOINTMENT-SERVICE",    "description", "Appointment management"),
                Map.of("path", "/api/records/**",       "target", "MEDICAL-RECORD-SERVICE", "description", "Medical records"),
                Map.of("path", "/api/billing/**",       "target", "BILLING-SERVICE",        "description", "Billing & invoices"),
                Map.of("path", "/api/auth/**",          "target", "API-GATEWAY (local)",    "description", "Authentication (login)")
        ));

        return Mono.just(info);
    }
}
