package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class QuestionResultResponse {
    private Long questionId;
    private int questionIndex;
    private Long correctOptionId;
    private int correctOptionPosition;
    private int totalPlayers;
    private int totalAnswered;
    private List<OptionAnswerCountResponse> answerDistribution;
    private List<PlayerQuestionResultResponse> results;
}
