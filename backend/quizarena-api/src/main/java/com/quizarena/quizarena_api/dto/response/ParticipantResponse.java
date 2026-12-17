package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ParticipantResponse {
    private Long id;
    private String displayName;
    private boolean guest;
    private boolean connected;
    private int score;
    private int correctAnswers;
    private long totalResponseTimeMs;
}
