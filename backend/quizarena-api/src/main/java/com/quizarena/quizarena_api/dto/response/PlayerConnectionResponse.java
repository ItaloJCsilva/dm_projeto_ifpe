package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PlayerConnectionResponse {
    private Long participantId;
    private String displayName;
    private boolean connected;
}
