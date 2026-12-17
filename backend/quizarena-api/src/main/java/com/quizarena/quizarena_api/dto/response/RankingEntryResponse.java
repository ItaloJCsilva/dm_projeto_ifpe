package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RankingEntryResponse {
    private int rank;
    private Long participantId;
    private String displayName;
    private boolean guest;
    private int score;
    private int correctAnswers;
    private long totalResponseTimeMs;
    private boolean connected;
}
