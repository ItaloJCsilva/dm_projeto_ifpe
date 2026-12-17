package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class WsErrorResponse {
    private String code;
    private String message;
}
