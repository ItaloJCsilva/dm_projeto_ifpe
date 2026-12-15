package com.quizarena.quizarena_api.dto.response;

import lombok.*;
import java.time.Instant;

/** Envelope único de todas as mensagens STOMP enviadas pelo servidor. */
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class WsEvent {
    private RoomEventType type;
    private String pin;
    private Instant timestamp;
    private Object data;

    public static WsEvent of(RoomEventType type, String pin, Object data) {
        return WsEvent.builder().type(type).pin(pin).timestamp(Instant.now()).data(data).build();
    }

    public static WsEvent error(String code, String message) {
        return WsEvent.builder()
                .type(RoomEventType.ERROR)
                .timestamp(Instant.now())
                .data(WsErrorResponse.builder().code(code).message(message).build())
                .build();
    }
}
