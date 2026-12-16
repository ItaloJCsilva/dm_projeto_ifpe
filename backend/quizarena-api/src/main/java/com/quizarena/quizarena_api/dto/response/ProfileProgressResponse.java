package com.quizarena.quizarena_api.dto.response;

import java.util.List;

public record ProfileProgressResponse(
        long experiencePoints,
        long completedMatches,
        long totalCorrectAnswers,
        List<AchievementResponse> achievements
) {
}
