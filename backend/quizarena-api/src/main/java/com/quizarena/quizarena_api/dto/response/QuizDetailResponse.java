package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.QuizVisibility;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuizDetailResponse {

    private Long id;
    private String title;
    private String description;
    private QuizVisibility visibility;
    private Long ownerId;
    private String ownerUsername;
    private int questionCount;
    private int totalPoints;
    private List<QuestionResponse> questions;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
