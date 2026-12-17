package com.quizarena.quizarena_api.dto.response;

import java.time.Instant;
import java.util.List;

public record TeacherReportResponse(
        Long quizId,
        String quizTitle,
        Instant generatedAt,
        int completedMatches,
        long participantCount,
        double averageScore,
        List<TeacherReportRoomResponse> matches
) {
}
