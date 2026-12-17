package com.quizarena.quizarena_api.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginRequest {

    @NotBlank(message = "Username ou email é obrigatório")
    private String usernameOrEmail;

    @NotBlank(message = "Senha é obrigatória")
    private String password;
}
