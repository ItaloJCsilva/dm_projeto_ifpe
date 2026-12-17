package com.quizarena.quizarena_api.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReorderQuestionsRequest {

    @NotEmpty(message = "A lista de IDs de perguntas é obrigatória")
    private List<@NotNull(message = "ID da pergunta é obrigatório") Long> questionIds;
}
