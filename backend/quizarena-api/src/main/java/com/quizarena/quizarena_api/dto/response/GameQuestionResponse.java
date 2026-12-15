package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.QuestionType;
import lombok.*;
import java.util.List;

/** Pergunta sanitizada enviada durante a partida (sem o gabarito). */
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class GameQuestionResponse {
    private Long id;
    private String text;
    private QuestionType type;
    private int timeLimitSeconds;
    private int points;
    private int index;
    private int totalQuestions;
    private List<GameOptionResponse> options;
}
