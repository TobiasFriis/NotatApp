package com.notatapp.notatapp.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class CorsConfig {

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuration = new CorsConfiguration();
    configuration.setAllowCredentials(true);
    configuration.addAllowedOrigin("http://100.105.50.64:5173");
    configuration.addAllowedOrigin("http://100.105.50.64:3000");
    configuration.addAllowedOrigin("http://localhost:3000");
    configuration.addAllowedOrigin("http://localhost:5173");
    configuration.addAllowedOrigin("http://100.84.169.41:5173");
    configuration.addAllowedOrigin("http://100.102.61.81:5173");
    configuration.addAllowedOrigin("http://100.89.205.105:5173");
    configuration.addAllowedOrigin("http://100.89.205.105:3000");
    configuration.addAllowedHeader("*");
    configuration.addAllowedMethod("*");
    configuration.addAllowedOrigin("https://notatapp.tail8c1939.ts.net");

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", configuration);
    return source;
  }
}
