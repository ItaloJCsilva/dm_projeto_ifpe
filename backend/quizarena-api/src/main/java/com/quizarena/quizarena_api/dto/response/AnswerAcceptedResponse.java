package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AnswerAcceptedResponse {
    private Long questionId;
    private int questionIndex;
    private Long optionId;
    private Instant answeredAt;
    private int answeredCount;
    private int totalPlayers;
}
