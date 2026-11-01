package com.mindcare.auth_service.notification;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class NotificationHttpConfig {

    // Tạo RestClient với giới hạn thời gian kết nối và đọc phản hồi.
    @Bean
    RestClient.Builder restClientBuilder() {
        var factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(10000);
        return RestClient.builder().requestFactory(factory);
    }
}
