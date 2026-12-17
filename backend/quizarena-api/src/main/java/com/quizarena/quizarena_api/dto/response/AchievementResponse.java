package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.AchievementCode;

import java.time.Instant;

public record AchievementResponse(
        AchievementCode code,
        String name,
        String description,
        Instant earnedAt
) {
}
