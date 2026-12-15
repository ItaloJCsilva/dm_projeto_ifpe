package com.quizarena.quizarena_api.dto.request;

import com.quizarena.quizarena_api.entity.QuizVisibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuizRequest {

    @NotBlank(message = "Título é obrigatório")
    @Size(min = 3, max = 150, message = "Título deve ter entre 3 e 150 caracteres")
    private String title;

    @Size(max = 1000, message = "Descrição deve ter no máximo 1000 caracteres")
    private String description;

    /**
     * Opcional. Quando ausente, o quiz é criado como PRIVATE.
     */
    private QuizVisibility visibility;
}
