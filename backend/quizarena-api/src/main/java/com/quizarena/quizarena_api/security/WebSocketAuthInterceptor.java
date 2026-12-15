package com.quizarena.quizarena_api.security;

import com.quizarena.quizarena_api.entity.GameRoom;
import com.quizarena.quizarena_api.entity.RoomParticipant;
import com.quizarena.quizarena_api.entity.RoomStatus;
import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import com.quizarena.quizarena_api.repository.RoomParticipantRepository;
import com.quizarena.quizarena_api.service.JwtService;
import com.quizarena.quizarena_api.service.UserDetailsServiceImpl;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.Date;
import java.util.List;

@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final List<String> TOKEN_HEADERS =
            List.of("Authorization", "authorization", "token", "access_token", "X-Authorization", "x-authorization");

    private final JwtService jwtService;
    private final UserDetailsServiceImpl userDetailsService;
    private final GameRoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        StompCommand command = accessor.getCommand();
        if (command == StompCommand.CONNECT || command == StompCommand.STOMP) {
            authenticateConnect(accessor);
        } else if (command == StompCommand.SEND) {
            requirePrincipal(accessor);
            String destination = accessor.getDestination();
            if (destination == null || !destination.startsWith("/app/")) {
                throw new MessagingException("Destino de envio não permitido: " + destination);
            }
        } else if (command == StompCommand.SUBSCRIBE) {
            RoomPrincipal principal = requirePrincipal(accessor);
            validateSubscription(principal, accessor.getDestination());
        }
        return message;
    }

    private void authenticateConnect(StompHeaderAccessor accessor) {
        String token = extractToken(accessor);
        if (token == null) {
            throw new MessagingException("Autenticação obrigatória: envie Authorization: Bearer <token> no CONNECT");
        }
        try {
            Claims claims = jwtService.parseClaims(token);
            String type = claims.get("type", String.class);
            if (JwtService.TokenType.PLAYER.name().equals(type)) {
                accessor.setUser(buildPlayerPrincipal(claims));
            } else if (JwtService.TokenType.ACCESS.name().equals(type)) {
                accessor.setUser(buildUserPrincipal(claims));
            } else {
                throw new MessagingException("Tipo de token não aceito no WebSocket");
            }
        } catch (JwtException | IllegalArgumentException ex) {
            throw new MessagingException("Token inválido ou expirado", ex);
        } catch (UsernameNotFoundException ex) {
            throw new MessagingException("Usuário do token não encontrado", ex);
        }
    }

    private RoomPrincipal buildPlayerPrincipal(Claims claims) {
        Long participantId = toLong(claims.get("participantId"));
        String roomPin = claims.get("roomPin", String.class);
        if (participantId == null || roomPin == null) {
            throw new MessagingException("Token de jogador inválido");
        }
        RoomParticipant participant = participantRepository.findByIdWithRoom(participantId)
                .orElseThrow(() -> new MessagingException("Jogador do token não encontrado"));
        if (!participant.getRoom().getPin().equals(roomPin)) {
            throw new MessagingException("Token não pertence a esta sala");
        }
        if (participant.getRoom().getStatus() == RoomStatus.CANCELLED) {
            throw new MessagingException("Esta sala foi encerrada");
        }
        Long userId = participant.getUser() != null ? participant.getUser().getId() : null;
        String username = participant.getUser() != null ? participant.getUser().getUsername() : null;
        return RoomPrincipal.player(participantId, userId, username, roomPin,
                participant.getDisplayName(), participant.isGuest());
    }

    private RoomPrincipal buildUserPrincipal(Claims claims) {
        String username = claims.getSubject();
        Date expiration = claims.getExpiration();
        if (username == null || expiration == null || expiration.before(new Date())) {
            throw new MessagingException("Token inválido ou expirado");
        }
        UserDetailsImpl userDetails = (UserDetailsImpl) userDetailsService.loadUserByUsername(username);
        User user = userDetails.getUser();
        String displayName = user.getFullName() != null && !user.getFullName().isBlank()
                ? user.getFullName() : user.getUsername();
        return RoomPrincipal.user(user.getId(), user.getUsername(), displayName);
    }

    private String extractToken(StompHeaderAccessor accessor) {
        for (String header : TOKEN_HEADERS) {
            String value = accessor.getFirstNativeHeader(header);
            if (value != null && !value.isBlank()) {
                String trimmed = value.trim();
                if (trimmed.regionMatches(true, 0, "Bearer ", 0, 7)) {
                    return trimmed.substring(7).trim();
                }
                return trimmed;
            }
        }
        return null;
    }

    private RoomPrincipal requirePrincipal(StompHeaderAccessor accessor) {
        Principal user = accessor.getUser();
        if (user instanceof RoomPrincipal roomPrincipal) {
            return roomPrincipal;
        }
        throw new MessagingException("Sessão WebSocket não autenticada");
    }

    private void validateSubscription(RoomPrincipal principal, String destination) {
        if (destination == null || destination.isBlank()) {
            throw new MessagingException("Destino de inscrição inválido");
        }
        if (destination.equals("/user/queue/room") || destination.equals("/user/queue/errors")) {
            return;
        }
        if (destination.startsWith("/topic/rooms/")) {
            String rest = destination.substring("/topic/rooms/".length());
            String pin = rest.contains("/") ? rest.substring(0, rest.indexOf('/')) : rest;
            if (pin.isBlank()) {
                throw new MessagingException("Destino de inscrição inválido");
            }
            validateRoomAccess(principal, pin);
            return;
        }
        throw new MessagingException("Inscrição não permitida: " + destination);
    }

    private void validateRoomAccess(RoomPrincipal principal, String pin) {
        if (principal.isPlayer()) {
            if (!pin.equals(principal.getRoomPin())) {
                throw new MessagingException("Jogador não pertence a esta sala");
            }
            return;
        }
        GameRoom room = roomRepository.findByPinWithHost(pin)
                .orElseThrow(() -> new MessagingException("Sala não encontrada"));
        boolean isHost = room.getHost().getId().equals(principal.getUserId());
        boolean isParticipant = participantRepository.existsByRoomIdAndUserId(room.getId(), principal.getUserId());
        if (!isHost && !isParticipant) {
            throw new MessagingException("Usuário não pertence a esta sala");
        }
    }

    private Long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value instanceof String text && !text.isBlank()) {
            return Long.parseLong(text);
        }
        return null;
    }
}
