package com.quizarena.quizarena_api.dto.response;

public record TeacherReportOptionResponse(
        Long optionId,
        String text,
        int position,
        boolean correct,
        long answerCount
) {
}
