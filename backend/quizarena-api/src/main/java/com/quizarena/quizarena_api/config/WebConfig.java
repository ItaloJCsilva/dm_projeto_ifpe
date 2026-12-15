package com.quizarena.quizarena_api.config;

import com.quizarena.quizarena_api.entity.QuizVisibility;
import org.springframework.context.annotation.Configuration;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Locale;

/**
 * Aceita valores de enum em parâmetros de query sem diferenciar maiúsculas de
 * minúsculas, alinhado ao accept-case-insensitive-enums do Jackson.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(String.class, QuizVisibility.class, source -> {
            if (source == null || source.isBlank()) {
                return null;
            }
            return QuizVisibility.valueOf(source.trim().toUpperCase(Locale.ROOT));
        });
    }
}
