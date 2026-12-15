package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.QuizVisibility;
import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuizSummaryResponse {

    private Long id;
    private String title;
    private String description;
    private QuizVisibility visibility;
    private Long ownerId;
    private String ownerUsername;
    private int questionCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
