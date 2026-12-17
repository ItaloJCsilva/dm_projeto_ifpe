package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class JoinRoomResponse {
    private String pin;
    private Long participantId;
    private String displayName;
    private boolean guest;
    private String playerToken;
    private String tokenType;
    private long expiresIn;
    private RoomResponse room;
}
