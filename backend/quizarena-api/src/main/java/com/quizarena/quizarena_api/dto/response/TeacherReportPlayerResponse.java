package com.quizarena.quizarena_api.dto.response;

public record TeacherReportPlayerResponse(
        Long participantId,
        String displayName,
        boolean guest,
        int rank,
        int score,
        int correctAnswers,
        long totalResponseTimeMs,
        long answeredQuestions
) {
}
