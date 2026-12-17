package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.response.RoomEventType;
import com.quizarena.quizarena_api.dto.response.WsEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Component
@RequiredArgsConstructor
public class GameEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public void publish(GameOutcome.PendingMessage message) {
        if (message.personal()) {
            messagingTemplate.convertAndSendToUser(message.target(), "/queue/room", message.event());
        } else {
            messagingTemplate.convertAndSend(roomTopic(message.target()), message.event());
        }
    }

    public void publishAll(GameOutcome outcome) {
        outcome.getMessages().forEach(this::publish);
    }

    public void broadcast(String pin, RoomEventType type, Object data) {
        messagingTemplate.convertAndSend(roomTopic(pin), WsEvent.of(type, pin, data));
    }

    public void broadcastAfterCommit(String pin, RoomEventType type, Object data) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    broadcast(pin, type, data);
                }
            });
        } else {
            broadcast(pin, type, data);
        }
    }

    public static String roomTopic(String pin) {
        return "/topic/rooms/" + pin;
    }
}
