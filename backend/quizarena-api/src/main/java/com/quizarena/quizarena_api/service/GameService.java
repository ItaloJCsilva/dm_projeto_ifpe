package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.request.SubmitAnswerRequest;
import com.quizarena.quizarena_api.exception.GameException;
import com.quizarena.quizarena_api.security.RoomPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Date;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Supplier;

/**
 * Orquestra o motor da partida: serializa operações por PIN com lock,
 * publica eventos após o commit e controla os cronômetros no servidor.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GameService {

    private final GameEngine engine;
    private final GameEventPublisher publisher;
    private final TaskScheduler gameTaskScheduler;

    private final ConcurrentHashMap<String, ReentrantLock> locks = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, ScheduledFuture<?>> timers = new ConcurrentHashMap<>();

    public void startGame(String pin, RoomPrincipal principal) {
        execute(pin, () -> engine.start(pin, principal.getUserId()));
    }

    public void next(String pin, RoomPrincipal principal) {
        execute(pin, () -> engine.next(pin, principal.getUserId()));
    }

    public void finish(String pin, RoomPrincipal principal) {
        execute(pin, () -> engine.finish(pin, principal.getUserId()));
    }

    public void cancel(String pin, RoomPrincipal principal) {
        execute(pin, () -> engine.cancel(pin, principal.getUserId()));
    }

    public void submitAnswer(String pin, RoomPrincipal principal, SubmitAnswerRequest request) {
        execute(pin, () -> engine.submitAnswer(pin, principal, request));
    }

    public void sync(String pin, RoomPrincipal principal) {
        execute(pin, () -> engine.sync(pin, principal));
    }

    public void markConnection(String pin, Long participantId, boolean connected) {
        if (pin == null || participantId == null) {
            return;
        }
        try {
            execute(pin, () -> engine.markConnection(pin, participantId, connected));
        } catch (Exception ex) {
            log.warn("Falha ao atualizar conexão do participante {} na sala {}: {}",
                    participantId, pin, ex.getMessage());
        }
    }

    private void execute(String pin, Supplier<GameOutcome> action) {
        ReentrantLock lock = locks.computeIfAbsent(pin, key -> new ReentrantLock());
        lock.lock();
        try {
            GameOutcome outcome = action.get();
            applyOutcome(pin, outcome);
            if (outcome.getDelayedError() != null) {
                throw outcome.getDelayedError();
            }
        } finally {
            lock.unlock();
        }
    }

    private void applyOutcome(String pin, GameOutcome outcome) {
        publisher.publishAll(outcome);
        final int questionIndex = outcome.getTimerQuestionIndex();
        final Instant fireAt = outcome.getTimerFireAt();
        switch (outcome.getTimerAction()) {
            case SCHEDULE_QUESTION_END -> scheduleTimer(pin, fireAt, () -> safeRun(pin, () ->
                    execute(pin, () -> engine.onQuestionTimeout(pin, questionIndex))));
            case SCHEDULE_REVEAL_ADVANCE -> scheduleTimer(pin, fireAt, () -> safeRun(pin, () ->
                    execute(pin, () -> engine.onRevealTimeout(pin, questionIndex))));
            case CANCEL -> cancelTimer(pin);
            case NONE -> { }
        }
    }

    private void scheduleTimer(String pin, Instant fireAt, Runnable task) {
        ScheduledFuture<?> future = gameTaskScheduler.schedule(task, Date.from(fireAt));
        ScheduledFuture<?> previous = future != null ? timers.put(pin, future) : null;
        if (previous != null) {
            previous.cancel(false);
        }
    }

    private void cancelTimer(String pin) {
        ScheduledFuture<?> future = timers.remove(pin);
        if (future != null) {
            future.cancel(false);
        }
    }

    private void safeRun(String pin, Runnable action) {
        try {
            action.run();
        } catch (GameException ex) {
            log.warn("Cronômetro da sala {} ignorado ({}): {}", pin, ex.getCode(), ex.getMessage());
        } catch (Exception ex) {
            log.error("Erro no cronômetro da sala {}", pin, ex);
        }
    }
}
