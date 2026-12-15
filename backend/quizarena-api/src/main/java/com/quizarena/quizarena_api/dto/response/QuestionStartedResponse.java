package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class QuestionStartedResponse {
    private GameQuestionResponse question;
    private Instant startedAt;
    private Instant endsAt;
    private Instant serverTime;
    private long remainingMs;
}
