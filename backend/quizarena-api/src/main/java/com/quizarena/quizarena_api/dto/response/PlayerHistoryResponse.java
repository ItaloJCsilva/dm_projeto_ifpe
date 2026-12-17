package com.quizarena.quizarena_api.dto.response;

import java.time.Instant;

public record PlayerHistoryResponse(
        String pin,
        Long quizId,
        String quizTitle,
        Instant finishedAt,
        int score,
        int correctAnswers,
        long totalQuestions,
        int rank,
        int participantCount,
        long experiencePointsEarned
) {
}
