package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.response.RoomEventType;
import com.quizarena.quizarena_api.dto.response.WsEvent;
import com.quizarena.quizarena_api.exception.GameException;
import lombok.Getter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Resultado de uma operação transacional do motor da partida: mensagens a
 * publicar após o commit, próxima ação de cronômetro e eventual erro que só
 * deve ser lançado depois de persistir/publicar (ex.: resposta atrasada que
 * encerra a pergunta).
 */
@Getter
public class GameOutcome {

    public enum TimerAction {
        NONE, SCHEDULE_QUESTION_END, SCHEDULE_REVEAL_ADVANCE, CANCEL
    }

    public record PendingMessage(boolean personal, String target, WsEvent event) {
    }

    private final String pin;
    private final List<PendingMessage> messages = new ArrayList<>();
    private TimerAction timerAction = TimerAction.NONE;
    private Instant timerFireAt;
    private int timerQuestionIndex = -1;
    private GameException delayedError;

    public GameOutcome(String pin) {
        this.pin = pin;
    }

    public void addBroadcast(RoomEventType type, Object data) {
        messages.add(new PendingMessage(false, pin, WsEvent.of(type, pin, data)));
    }

    public void addPrivate(String principalName, RoomEventType type, Object data) {
        messages.add(new PendingMessage(true, principalName, WsEvent.of(type, pin, data)));
    }

    public void scheduleQuestionEnd(Instant fireAt, int questionIndex) {
        this.timerAction = TimerAction.SCHEDULE_QUESTION_END;
        this.timerFireAt = fireAt;
        this.timerQuestionIndex = questionIndex;
    }

    public void scheduleRevealAdvance(Instant fireAt, int questionIndex) {
        this.timerAction = TimerAction.SCHEDULE_REVEAL_ADVANCE;
        this.timerFireAt = fireAt;
        this.timerQuestionIndex = questionIndex;
    }

    public void cancelTimer() {
        this.timerAction = TimerAction.CANCEL;
        this.timerFireAt = null;
        this.timerQuestionIndex = -1;
    }

    public void setDelayedError(GameException delayedError) {
        this.delayedError = delayedError;
    }
}
