package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PlayerQuestionResultResponse {
    private Long participantId;
    private String displayName;
    private boolean guest;
    private boolean answered;
    private Long selectedOptionId;
    private boolean correct;
    private Long responseTimeMs;
    private int pointsEarned;
    private int totalScore;
    private int rank;
}
