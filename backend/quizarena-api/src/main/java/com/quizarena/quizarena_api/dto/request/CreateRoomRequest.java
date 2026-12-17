package com.quizarena.quizarena_api.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class CreateRoomRequest {
    @NotNull(message = "ID do quiz é obrigatório")
    private Long quizId;
}
