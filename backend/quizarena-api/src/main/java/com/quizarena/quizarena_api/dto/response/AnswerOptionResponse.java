package com.quizarena.quizarena_api.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AnswerOptionResponse {

    private Long id;
    private String text;

    /**
     * Fica nulo (e é omitido do JSON) quando o solicitante não é o dono do quiz.
     */
    private Boolean correct;

    private int position;
}
