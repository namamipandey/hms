package com.healthcare.gateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerResponse;

/**
 * SPA (Single Page Application) routing configuration for WebFlux.
 *
 * Spring Cloud Gateway runs on Netty (WebFlux), so we CANNOT use WebMvcConfigurer.
 * Instead, we use a RouterFunction to serve static resources from classpath:/static/
 * and forward unknown non-API paths to index.html for React Router to handle.
 *
 * This handles "deep linking" — refreshing the browser on /patients or /billing
 * will serve index.html instead of returning a 404.
 *
 * Eclipse compatibility: This is a standard Spring bean — works in any IDE.
 */
@Configuration
public class WebConfig {

    /**
     * Serve the React app's static assets (JS, CSS, images) from classpath:/static/
     * AND forward all non-API, non-file paths to index.html for client-side routing.
     */
    @Bean
    public RouterFunction<ServerResponse> spaRouter() {
        // Serve static files (CSS, JS, images, favicon, etc.) from classpath:/static/
        RouterFunction<ServerResponse> staticResources = RouterFunctions
                .resources("/**", new ClassPathResource("static/"));

        // For any non-API, non-file path (no dot in last segment), serve index.html
        // This enables React Router deep linking (e.g., /patients, /appointments)
        RouterFunction<ServerResponse> spaFallback = RouterFunctions.route(
                request -> {
                    String path = request.uri().getPath();
                    // Don't intercept: API routes, auth routes, actuator, or file requests (with extensions)
                    if (path.startsWith("/api/") ||
                        path.startsWith("/actuator") ||
                        path.startsWith("/eureka") ||
                        path.contains(".")) {
                        return false;
                    }
                    return true;
                },
                request -> ServerResponse.ok().bodyValue(new ClassPathResource("static/index.html"))
        );

        return staticResources.and(spaFallback);
    }
}
