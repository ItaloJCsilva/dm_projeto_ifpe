package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomCancelledResponse {
    private String pin;
    private Instant cancelledAt;
}
