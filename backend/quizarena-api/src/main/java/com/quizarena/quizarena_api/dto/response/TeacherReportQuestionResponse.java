package com.quizarena.quizarena_api.dto.response;

import java.util.List;

public record TeacherReportQuestionResponse(
        Long questionId,
        int position,
        String text,
        int timeLimitSeconds,
        long totalAnswered,
        long correctAnswers,
        double accuracyPercent,
        long averageResponseTimeMs,
        List<TeacherReportOptionResponse> options
) {
}
