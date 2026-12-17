package com.quizarena.quizarena_api.dto.request;

import com.quizarena.quizarena_api.entity.QuestionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuestionRequest {

    @NotBlank(message = "Enunciado é obrigatório")
    @Size(max = 500, message = "Enunciado deve ter no máximo 500 caracteres")
    private String text;

    @NotNull(message = "Tipo da pergunta é obrigatório")
    private QuestionType type;

    /**
     * Opcional. Quando ausente, o padrão é 20 segundos.
     */
    @Min(value = 5, message = "Tempo limite mínimo é 5 segundos")
    @Max(value = 120, message = "Tempo limite máximo é 120 segundos")
    private Integer timeLimitSeconds;

    /**
     * Opcional. Quando ausente, o padrão é 1000 pontos.
     */
    @Min(value = 100, message = "Pontuação mínima é 100")
    @Max(value = 2000, message = "Pontuação máxima é 2000")
    private Integer points;

    @NotNull(message = "Opções são obrigatórias")
    @Size(min = 2, max = 6, message = "A pergunta deve ter entre 2 e 6 opções")
    @Valid
    private List<AnswerOptionRequest> options;
}
