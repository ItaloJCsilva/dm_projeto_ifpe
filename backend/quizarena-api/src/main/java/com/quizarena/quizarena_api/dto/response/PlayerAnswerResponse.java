package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PlayerAnswerResponse {
    private Long questionId;
    private Long selectedOptionId;
    private Instant answeredAt;
    private Long responseTimeMs;
}
