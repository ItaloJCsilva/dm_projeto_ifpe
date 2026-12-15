package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class GameFinishedResponse {
    private String pin;
    private String quizTitle;
    private Instant finishedAt;
    private int totalQuestions;
    private List<RankingEntryResponse> ranking;
}
