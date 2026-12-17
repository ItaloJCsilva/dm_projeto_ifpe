package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class GameStartedResponse {
    private String pin;
    private String quizTitle;
    private int totalQuestions;
    private Instant startedAt;
}
