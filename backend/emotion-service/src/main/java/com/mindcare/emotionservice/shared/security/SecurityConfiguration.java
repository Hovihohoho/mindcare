package com.mindcare.emotionservice.shared.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mindcare.emotionservice.shared.web.CorrelationIdFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfiguration {

    @Bean
    // Tạo bộ ghi phản hồi lỗi bảo mật.
    SecurityErrorResponseWriter securityErrorResponseWriter(ObjectMapper objectMapper) {
        return new SecurityErrorResponseWriter(objectMapper);
    }

    @Bean
    // Tạo bộ xử lý lỗi xác thực.
    GatewayAuthenticationEntryPoint gatewayAuthenticationEntryPoint(
            SecurityErrorResponseWriter errorResponseWriter
    ) {
        return new GatewayAuthenticationEntryPoint(errorResponseWriter);
    }

    @Bean
    // Tạo bộ xử lý lỗi từ chối truy cập.
    GatewayAccessDeniedHandler gatewayAccessDeniedHandler(SecurityErrorResponseWriter errorResponseWriter) {
        return new GatewayAccessDeniedHandler(errorResponseWriter);
    }

    @Bean
    // Cấu hình bộ lọc, xác thực và phân quyền cho API.
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            GatewayAuthenticationEntryPoint authenticationEntryPoint,
            GatewayAccessDeniedHandler accessDeniedHandler,
            @Value("${app.internal-secret:}") String internalSecret
    ) throws Exception {
        CorrelationIdFilter correlationIdFilter = new CorrelationIdFilter();
        GatewayUserAuthenticationFilter gatewayUserAuthenticationFilter =
                new GatewayUserAuthenticationFilter(authenticationEntryPoint, internalSecret);
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/api/v1/internal/reminder-status/**").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasAuthority(UserRole.ROLE_ADMIN.name())
                        .requestMatchers("/api/v1/assessments", "/api/v1/assessments/**")
                        .hasAuthority(UserRole.ROLE_USER.name())
                        .requestMatchers("/api/v1/assessment-results", "/api/v1/assessment-results/**")
                        .hasAuthority(UserRole.ROLE_USER.name())
                        .requestMatchers("/api/v1/risk-alerts", "/api/v1/risk-alerts/**", "/api/v1/privacy/**")
                        .hasAuthority(UserRole.ROLE_USER.name())
                        .requestMatchers("/api/v1/health-metrics", "/api/v1/health-metrics/**")
                        .hasAuthority(UserRole.ROLE_USER.name())
                        .requestMatchers("/api/v1/self-care-plan", "/api/v1/self-care-plan/**", "/api/v1/self-care-plans", "/api/v1/self-care-plans/**")
                        .hasAuthority(UserRole.ROLE_USER.name())
                        .anyRequest().authenticated())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .addFilterBefore(correlationIdFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(gatewayUserAuthenticationFilter, CorrelationIdFilter.class)
                .cors(Customizer.withDefaults())
                .build();
    }
}
