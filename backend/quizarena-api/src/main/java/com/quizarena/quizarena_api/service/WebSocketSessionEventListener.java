package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.security.RoomPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;

@Component
@RequiredArgsConstructor
public class WebSocketSessionEventListener {

    private final GameService gameService;

    @EventListener
    public void onConnected(SessionConnectedEvent event) {
        RoomPrincipal principal = extractPrincipal(event.getUser(), event.getMessage());
        if (principal != null && principal.getParticipantId() != null) {
            gameService.markConnection(principal.getRoomPin(), principal.getParticipantId(), true);
        }
    }

    @EventListener
    public void onDisconnected(SessionDisconnectEvent event) {
        RoomPrincipal principal = extractPrincipal(event.getUser(), event.getMessage());
        if (principal != null && principal.getParticipantId() != null) {
            gameService.markConnection(principal.getRoomPin(), principal.getParticipantId(), false);
        }
    }

    private RoomPrincipal extractPrincipal(Principal eventUser, org.springframework.messaging.Message<?> message) {
        if (eventUser instanceof RoomPrincipal roomPrincipal) {
            return roomPrincipal;
        }
        if (message != null) {
            StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
            if (accessor.getUser() instanceof RoomPrincipal roomPrincipal) {
                return roomPrincipal;
            }
        }
        return null;
    }
}
