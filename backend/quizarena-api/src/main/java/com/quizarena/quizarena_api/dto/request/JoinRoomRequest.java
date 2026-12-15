package com.quizarena.quizarena_api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class JoinRoomRequest {
    @NotBlank(message = "Nome de exibição é obrigatório")
    @Size(min = 2, max = 30, message = "Nome de exibição deve ter entre 2 e 30 caracteres")
    private String displayName;
}
