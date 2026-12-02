package com.mindcare.emotionservice.shared.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class TimeConfig {

    @Bean
    // Cung cấp đồng hồ UTC cho ứng dụng.
    Clock applicationClock() {
        return Clock.systemUTC();
    }
}
