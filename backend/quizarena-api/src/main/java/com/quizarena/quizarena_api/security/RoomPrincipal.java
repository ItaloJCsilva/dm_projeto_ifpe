package com.quizarena.quizarena_api.security;

import lombok.Getter;

import java.io.Serial;
import java.io.Serializable;
import java.security.Principal;

/**
 * Identidade autenticada na sessão STOMP. Pode representar um usuário
 * cadastrado (host ou jogador logado) ou um jogador/convidado vinculado a
 * uma sala específica.
 */
@Getter
public class RoomPrincipal implements Principal, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private final String name;
    private final Long userId;
    private final String username;
    private final Long participantId;
    private final String roomPin;
    private final String displayName;
    private final boolean guest;

    private RoomPrincipal(String name, Long userId, String username, Long participantId,
                          String roomPin, String displayName, boolean guest) {
        this.name = name;
        this.userId = userId;
        this.username = username;
        this.participantId = participantId;
        this.roomPin = roomPin;
        this.displayName = displayName;
        this.guest = guest;
    }

    public static RoomPrincipal user(Long userId, String username, String displayName) {
        return new RoomPrincipal("user:" + userId, userId, username, null, null, displayName, false);
    }

    public static RoomPrincipal player(Long participantId, Long userId, String username,
                                       String roomPin, String displayName, boolean guest) {
        return new RoomPrincipal("player:" + participantId, userId, username, participantId,
                roomPin, displayName, guest);
    }

    public boolean isPlayer() {
        return participantId != null;
    }
}
