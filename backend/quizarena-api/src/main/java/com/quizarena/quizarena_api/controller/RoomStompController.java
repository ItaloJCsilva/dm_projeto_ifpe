package com.quizarena.quizarena_api.controller;

import com.quizarena.quizarena_api.dto.request.SubmitAnswerRequest;
import com.quizarena.quizarena_api.dto.response.WsEvent;
import com.quizarena.quizarena_api.exception.GameException;
import com.quizarena.quizarena_api.security.RoomPrincipal;
import com.quizarena.quizarena_api.service.GameService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Slf4j
@Controller
@RequiredArgsConstructor
public class RoomStompController {

    private final GameService gameService;

    @MessageMapping("/rooms/{pin}/sync")
    public void sync(@DestinationVariable String pin, Principal principal) {
        gameService.sync(pin, requirePrincipal(principal));
    }

    @MessageMapping("/rooms/{pin}/answer")
    public void answer(@DestinationVariable String pin,
                       @Payload SubmitAnswerRequest request,
                       Principal principal) {
        gameService.submitAnswer(pin, requirePrincipal(principal), request);
    }

    @MessageMapping("/rooms/{pin}/host/start")
    public void start(@DestinationVariable String pin, Principal principal) {
        gameService.startGame(pin, requirePrincipal(principal));
    }

    @MessageMapping("/rooms/{pin}/host/next")
    public void next(@DestinationVariable String pin, Principal principal) {
        gameService.next(pin, requirePrincipal(principal));
    }

    @MessageMapping("/rooms/{pin}/host/finish")
    public void finish(@DestinationVariable String pin, Principal principal) {
        gameService.finish(pin, requirePrincipal(principal));
    }

    @MessageMapping("/rooms/{pin}/host/cancel")
    public void cancel(@DestinationVariable String pin, Principal principal) {
        gameService.cancel(pin, requirePrincipal(principal));
    }

    @MessageExceptionHandler(GameException.class)
    @SendToUser(destinations = "/queue/errors", broadcast = false)
    public WsEvent handleGameException(GameException ex) {
        return WsEvent.error(ex.getCode(), ex.getMessage());
    }

    @MessageExceptionHandler(Exception.class)
    @SendToUser(destinations = "/queue/errors", broadcast = false)
    public WsEvent handleException(Exception ex) {
        log.error("Erro não tratado em mensagem STOMP", ex);
        return WsEvent.error("INTERNAL_ERROR", "Erro interno ao processar a mensagem");
    }

    private RoomPrincipal requirePrincipal(Principal principal) {
        if (principal instanceof RoomPrincipal roomPrincipal) {
            return roomPrincipal;
        }
        throw new GameException("UNAUTHENTICATED", "Sessão WebSocket não autenticada");
    }
}
