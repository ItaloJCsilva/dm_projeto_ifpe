package com.quizarena.quizarena_api.dto.response;

import java.time.Instant;
import java.util.List;

public record TeacherReportRoomResponse(
        String pin,
        String quizTitle,
        Instant finishedAt,
        int participantCount,
        double averageScore,
        List<TeacherReportPlayerResponse> players,
        List<TeacherReportQuestionResponse> questions
) {
}
