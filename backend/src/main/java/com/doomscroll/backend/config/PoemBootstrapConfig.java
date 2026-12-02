package com.doomscroll.backend.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.doomscroll.backend.services.PoemInitializationService;

@Configuration
public class PoemBootstrapConfig {

    @Bean
    public ApplicationRunner initializePoems(
            PoemInitializationService initializationService
    ) {
        return args -> initializationService.initializePoems();
    }
}