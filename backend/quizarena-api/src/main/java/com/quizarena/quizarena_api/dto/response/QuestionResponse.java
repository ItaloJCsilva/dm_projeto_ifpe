package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.QuestionType;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuestionResponse {

    private Long id;
    private String text;
    private QuestionType type;
    private int timeLimitSeconds;
    private int points;
    private int position;
    private List<AnswerOptionResponse> options;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
