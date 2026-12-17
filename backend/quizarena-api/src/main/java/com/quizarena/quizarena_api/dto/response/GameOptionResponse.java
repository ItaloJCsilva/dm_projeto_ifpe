package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class GameOptionResponse {
    private Long id;
    private String text;
    private int position;
}
