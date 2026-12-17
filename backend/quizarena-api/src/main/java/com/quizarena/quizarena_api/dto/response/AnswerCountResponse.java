package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AnswerCountResponse {
    private Long questionId;
    private int questionIndex;
    private int answeredCount;
    private int totalPlayers;
}
