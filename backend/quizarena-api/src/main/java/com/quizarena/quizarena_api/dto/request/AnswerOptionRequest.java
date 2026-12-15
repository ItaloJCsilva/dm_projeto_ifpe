package com.quizarena.quizarena_api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnswerOptionRequest {

    @NotBlank(message = "Texto da opção é obrigatório")
    @Size(max = 300, message = "Texto da opção deve ter no máximo 300 caracteres")
    private String text;

    /**
     * Marca a alternativa correta. Exatamente uma opção deve ser correta.
     */
    private boolean correct;
}
