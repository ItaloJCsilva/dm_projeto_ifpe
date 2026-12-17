package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.config.GameProperties;
import com.quizarena.quizarena_api.dto.request.SubmitAnswerRequest;
import com.quizarena.quizarena_api.dto.response.*;
import com.quizarena.quizarena_api.entity.*;
import com.quizarena.quizarena_api.exception.GameException;
import com.quizarena.quizarena_api.repository.*;
import com.quizarena.quizarena_api.security.RoomPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

/**
 * Regras transacionais da partida. Deve ser chamado pelo GameService, que
 * serializa operações por sala com lock e publica as mensagens após o commit.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class GameEngine {

    private final GameRoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;
    private final PlayerAnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final GameViewMapper mapper;
    private final ScoreCalculator scoreCalculator;
    private final GameProperties properties;
    private final Clock clock;
    private final PlayerProgressService playerProgressService;
    private final RoomQuestionSnapshotRepository snapshotRepository;

    public GameOutcome start(String pin, Long hostUserId) {
        GameRoom room = getRoom(pin);
        requireHost(room, hostUserId);
        if (room.getStatus() != RoomStatus.LOBBY) {
            throw new GameException("INVALID_STATE", "A partida não está no lobby");
        }
        List<Question> questions = getQuestions(room);
        if (questions.isEmpty()) {
            throw new GameException("QUIZ_EMPTY", "O quiz não possui perguntas");
        }
        List<RoomParticipant> participants = getParticipants(room);
        if (participants.isEmpty()) {
            throw new GameException("NO_PLAYERS", "É necessário pelo menos um jogador no lobby para iniciar");
        }

        Instant now = Instant.now(clock);
        room.setStartedAt(now);
        room.setQuizTitleSnapshot(room.getQuiz().getTitle());
        snapshotRepository.saveAll(createQuestionSnapshots(room, questions));
        GameOutcome outcome = new GameOutcome(pin);
        outcome.addBroadcast(RoomEventType.GAME_STARTED, GameStartedResponse.builder()
                .pin(pin)
                .quizTitle(room.getQuiz().getTitle())
                .totalQuestions(questions.size())
                .startedAt(now)
                .build());
        startQuestion(room, questions, 0, now, outcome);
        return outcome;
    }

    private List<RoomQuestionSnapshot> createQuestionSnapshots(GameRoom room, List<Question> questions) {
        return questions.stream().map(question -> {
            RoomQuestionSnapshot snapshot = new RoomQuestionSnapshot();
            snapshot.setRoom(room);
            snapshot.setSourceQuestionId(question.getId());
            snapshot.setText(question.getText());
            snapshot.setType(question.getType());
            snapshot.setTimeLimitSeconds(question.getTimeLimitSeconds());
            snapshot.setPoints(question.getPoints());
            snapshot.setPosition(question.getPosition());
            question.getOptions().stream()
                    .sorted(java.util.Comparator.comparingInt(AnswerOption::getPosition))
                    .forEach(option -> {
                        RoomOptionSnapshot optionSnapshot = new RoomOptionSnapshot();
                        optionSnapshot.setSourceOptionId(option.getId());
                        optionSnapshot.setText(option.getText());
                        optionSnapshot.setPosition(option.getPosition());
                        optionSnapshot.setCorrect(option.isCorrect());
                        snapshot.addOption(optionSnapshot);
                    });
            return snapshot;
        }).toList();
    }

    public GameOutcome next(String pin, Long hostUserId) {
        GameRoom room = getRoom(pin);
        requireHost(room, hostUserId);
        GameOutcome outcome = new GameOutcome(pin);
        List<Question> questions = getQuestions(room);
        List<RoomParticipant> participants = getParticipants(room);
        Instant now = Instant.now(clock);

        if (room.getStatus() == RoomStatus.QUESTION_ACTIVE) {
            endQuestion(room, questions, participants, room.getCurrentQuestionIndex(), now, outcome);
        } else if (room.getStatus() == RoomStatus.QUESTION_RESULT) {
            advanceFromResult(room, questions, participants, now, outcome);
        } else if (room.getStatus() == RoomStatus.LOBBY) {
            throw new GameException("INVALID_STATE", "A partida ainda não foi iniciada");
        } else {
            throw new GameException("INVALID_STATE", "A partida já foi encerrada");
        }
        return outcome;
    }

    private void startQuestion(GameRoom room, List<Question> questions, int index,
                               Instant now, GameOutcome outcome) {
        Question question = questions.get(index);
        long limitMs = question.getTimeLimitSeconds() * 1000L;
        Instant endsAt = now.plusMillis(limitMs);

        room.setStatus(RoomStatus.QUESTION_ACTIVE);
        room.setCurrentQuestionIndex(index);
        room.setQuestionStartedAt(now);
        room.setQuestionEndsAt(endsAt);
        room.setRevealEndsAt(null);
        roomRepository.save(room);

        GameQuestionResponse gameQuestion = mapper.toGameQuestion(question, index, questions.size());
        outcome.addBroadcast(RoomEventType.QUESTION_STARTED, QuestionStartedResponse.builder()
                .question(gameQuestion)
                .startedAt(now)
                .endsAt(endsAt)
                .serverTime(now)
                .remainingMs(limitMs)
                .build());
        outcome.scheduleQuestionEnd(endsAt, index);
    }

    private void endQuestion(GameRoom room, List<Question> questions, List<RoomParticipant> participants,
                             int index, Instant now, GameOutcome outcome) {
        Question question = questions.get(index);
        List<PlayerAnswer> answers =
                answerRepository.findByRoomIdAndQuestionIdWithDetails(room.getId(), question.getId());

        Instant revealEndsAt = now.plusMillis(properties.getRevealDurationMs());
        room.setStatus(RoomStatus.QUESTION_RESULT);
        room.setRevealEndsAt(revealEndsAt);
        roomRepository.save(room);

        outcome.addBroadcast(RoomEventType.QUESTION_ENDED,
                mapper.toQuestionResult(question, index, participants, answers));
        outcome.addBroadcast(RoomEventType.RANKING_UPDATED, mapper.toRanking(room, participants, now));
        outcome.scheduleRevealAdvance(revealEndsAt, index);
    }

    private void advanceFromResult(GameRoom room, List<Question> questions, List<RoomParticipant> participants,
                                   Instant now, GameOutcome outcome) {
        int nextIndex = room.getCurrentQuestionIndex() + 1;
        if (nextIndex < questions.size()) {
            startQuestion(room, questions, nextIndex, now, outcome);
        } else {
            finishInternal(room, questions, participants, now, outcome);
        }
    }

    private void finishInternal(GameRoom room, List<Question> questions, List<RoomParticipant> participants,
                                Instant now, GameOutcome outcome) {
        room.setStatus(RoomStatus.FINISHED);
        room.setFinishedAt(now);
        room.setRevealEndsAt(null);
        roomRepository.save(room);
        playerProgressService.awardCompletedMatch(room, participants, questions.size());

        outcome.addBroadcast(RoomEventType.GAME_FINISHED, GameFinishedResponse.builder()
                .pin(room.getPin())
                .quizTitle(room.getQuiz().getTitle())
                .finishedAt(now)
                .totalQuestions(questions.size())
                .ranking(mapper.buildRanking(participants))
                .build());
        outcome.cancelTimer();
    }

    public GameOutcome finish(String pin, Long hostUserId) {
        GameRoom room = getRoom(pin);
        requireHost(room, hostUserId);
        if (room.getStatus() == RoomStatus.LOBBY) {
            throw new GameException("INVALID_STATE", "Use cancelar para encerrar a sala antes do início");
        }
        if (room.getStatus() == RoomStatus.FINISHED || room.getStatus() == RoomStatus.CANCELLED) {
            throw new GameException("INVALID_STATE", "A partida já foi encerrada");
        }
        GameOutcome outcome = new GameOutcome(pin);
        finishInternal(room, getQuestions(room), getParticipants(room), Instant.now(clock), outcome);
        return outcome;
    }

    public GameOutcome cancel(String pin, Long hostUserId) {
        GameRoom room = getRoom(pin);
        requireHost(room, hostUserId);
        if (room.getStatus() != RoomStatus.LOBBY) {
            GameException error = new GameException("INVALID_STATE",
                    room.getStatus() == RoomStatus.FINISHED || room.getStatus() == RoomStatus.CANCELLED
                            ? "A sala já foi encerrada"
                            : "A partida já foi iniciada; use finalizar");
            throw error;
        }
        Instant now = Instant.now(clock);
        room.setStatus(RoomStatus.CANCELLED);
        room.setFinishedAt(now);
        roomRepository.save(room);

        GameOutcome outcome = new GameOutcome(pin);
        outcome.addBroadcast(RoomEventType.ROOM_CANCELLED, RoomCancelledResponse.builder()
                .pin(pin)
                .cancelledAt(now)
                .build());
        outcome.cancelTimer();
        return outcome;
    }

    public GameOutcome submitAnswer(String pin, RoomPrincipal principal, SubmitAnswerRequest request) {
        GameRoom room = getRoom(pin);
        RoomParticipant participant = resolveParticipant(room, principal);
        Instant now = Instant.now(clock);

        if (room.getStatus() == RoomStatus.LOBBY) {
            throw new GameException("QUESTION_NOT_ACTIVE", "A partida ainda não foi iniciada");
        }
        if (room.getStatus() == RoomStatus.CANCELLED) {
            throw new GameException("QUESTION_NOT_ACTIVE", "A sala foi encerrada");
        }
        if (room.getStatus() != RoomStatus.QUESTION_ACTIVE) {
            throw new GameException("QUESTION_NOT_ACTIVE", "A pergunta não está ativa");
        }
        if (request == null || request.getOptionId() == null) {
            throw new GameException("INVALID_PAYLOAD", "Informe o optionId da alternativa escolhida");
        }

        List<Question> questions = getQuestions(room);
        List<RoomParticipant> participants = getParticipants(room);
        int index = room.getCurrentQuestionIndex();
        if (index < 0 || index >= questions.size()) {
            throw new GameException("INVALID_STATE", "Estado da partida inconsistente");
        }
        GameOutcome outcome = new GameOutcome(pin);

        if (room.getQuestionEndsAt() != null && now.isAfter(room.getQuestionEndsAt())) {
            endQuestion(room, questions, participants, index, now, outcome);
            outcome.setDelayedError(new GameException("ANSWER_TOO_LATE",
                    "O tempo para responder esta pergunta acabou"));
            return outcome;
        }

        Question question = questions.get(index);
        if (request.getQuestionId() != null && !Objects.equals(request.getQuestionId(), question.getId())) {
            throw new GameException("INVALID_QUESTION", "A resposta não corresponde à pergunta atual");
        }
        AnswerOption option = question.getOptions().stream()
                .filter(o -> Objects.equals(o.getId(), request.getOptionId()))
                .findFirst()
                .orElseThrow(() -> new GameException("INVALID_OPTION",
                        "Alternativa inválida para a pergunta atual"));
        if (answerRepository.existsByParticipantIdAndQuestionId(participant.getId(), question.getId())) {
            throw new GameException("ALREADY_ANSWERED", "Você já respondeu esta pergunta");
        }
        recordAnswer(pin, principal.getName(), room, participant, question, option, questions, participants, index, now, outcome);
        return outcome;
    }

    private void recordAnswer(String pin, String principalName, GameRoom room, RoomParticipant participant,
                              Question question, AnswerOption option, List<Question> questions,
                              List<RoomParticipant> participants, int index, Instant now, GameOutcome outcome) {
        long limitMs = question.getTimeLimitSeconds() * 1000L;
        long elapsed = Math.max(0, Math.min(
                Duration.between(room.getQuestionStartedAt(), now).toMillis(), limitMs));
        boolean correct = option.isCorrect();
        int points = correct ? scoreCalculator.calculate(question.getPoints(), elapsed, limitMs) : 0;

        PlayerAnswer answer = new PlayerAnswer();
        answer.setRoom(room);
        answer.setParticipant(participant);
        answer.setQuestion(question);
        answer.setSelectedOption(option);
        answer.setCorrect(correct);
        answer.setResponseTimeMs(elapsed);
        answer.setPointsEarned(points);
        answer.setAnsweredAt(now);
        answerRepository.save(answer);

        participant.setScore(participant.getScore() + points);
        if (correct) {
            participant.setCorrectAnswers(participant.getCorrectAnswers() + 1);
            participant.setTotalResponseTimeMs(participant.getTotalResponseTimeMs() + elapsed);
        }
        participantRepository.save(participant);

        int totalPlayers = participants.size();
        int answeredCount = (int) answerRepository.countByRoomIdAndQuestionId(room.getId(), question.getId());

        outcome.addPrivate(principalName, RoomEventType.ANSWER_ACCEPTED, AnswerAcceptedResponse.builder()
                .questionId(question.getId())
                .questionIndex(index)
                .optionId(option.getId())
                .answeredAt(now)
                .answeredCount(answeredCount)
                .totalPlayers(totalPlayers)
                .build());
        outcome.addBroadcast(RoomEventType.ANSWER_COUNT_UPDATED, AnswerCountResponse.builder()
                .questionId(question.getId())
                .questionIndex(index)
                .answeredCount(answeredCount)
                .totalPlayers(totalPlayers)
                .build());

        if (totalPlayers > 0 && answeredCount >= totalPlayers) {
            endQuestion(room, questions, participants, index, now, outcome);
        }
    }

    public GameOutcome onQuestionTimeout(String pin, int questionIndex) {
        GameRoom room = getRoom(pin);
        if (room.getStatus() != RoomStatus.QUESTION_ACTIVE
                || room.getCurrentQuestionIndex() != questionIndex) {
            return new GameOutcome(pin);
        }
        GameOutcome outcome = new GameOutcome(pin);
        endQuestion(room, getQuestions(room), getParticipants(room), questionIndex,
                Instant.now(clock), outcome);
        return outcome;
    }

    public GameOutcome onRevealTimeout(String pin, int questionIndex) {
        GameRoom room = getRoom(pin);
        if (!properties.isAutoAdvance()
                || room.getStatus() != RoomStatus.QUESTION_RESULT
                || room.getCurrentQuestionIndex() != questionIndex) {
            return new GameOutcome(pin);
        }
        GameOutcome outcome = new GameOutcome(pin);
        advanceFromResult(room, getQuestions(room), getParticipants(room),
                Instant.now(clock), outcome);
        return outcome;
    }

    public GameOutcome sync(String pin, RoomPrincipal principal) {
        GameRoom room = getRoom(pin);
        if (principal.getRoomPin() != null && !principal.getRoomPin().equals(pin)) {
            throw new GameException("FORBIDDEN", "Você não pertence a esta sala");
        }
        List<RoomParticipant> participants = getParticipants(room);
        RoomParticipant participant = resolveSyncParticipant(room, participants, principal);
        Instant now = Instant.now(clock);
        int totalQuestions = (int) questionRepository.countByQuizId(room.getQuiz().getId());
        int index = room.getCurrentQuestionIndex();

        GameQuestionResponse gameQuestion = null;
        QuestionResultResponse lastResult = null;
        PlayerAnswerResponse yourAnswer = null;
        int answeredCount = 0;
        Long remainingMs = 0L;
        boolean hasQuestion = room.getStatus() == RoomStatus.QUESTION_ACTIVE
                || room.getStatus() == RoomStatus.QUESTION_RESULT;

        if (hasQuestion) {
            List<Question> questions = getQuestions(room);
            if (index >= 0 && index < questions.size()) {
                Question question = questions.get(index);
                gameQuestion = mapper.toGameQuestion(question, index, questions.size());
                List<PlayerAnswer> answers = answerRepository
                        .findByRoomIdAndQuestionIdWithDetails(room.getId(), question.getId());
                answeredCount = answers.size();
                if (participant != null) {
                    Long participantId = participant.getId();
                    PlayerAnswer mine = answers.stream()
                            .filter(a -> a.getParticipant().getId().equals(participantId))
                            .findFirst().orElse(null);
                    yourAnswer = mapper.toPlayerAnswer(mine);
                }
                if (room.getStatus() == RoomStatus.QUESTION_ACTIVE) {
                    remainingMs = room.getQuestionEndsAt() != null
                            ? Math.max(0, Duration.between(now, room.getQuestionEndsAt()).toMillis()) : 0;
                } else {
                    lastResult = mapper.toQuestionResult(question, index, participants, answers);
                    remainingMs = properties.isAutoAdvance() && room.getRevealEndsAt() != null
                            ? Math.max(0, Duration.between(now, room.getRevealEndsAt()).toMillis()) : null;
                }
            }
        }

        StateSyncResponse response = StateSyncResponse.builder()
                .pin(room.getPin())
                .status(room.getStatus())
                .quizId(room.getQuiz().getId())
                .quizTitle(room.getQuiz().getTitle())
                .hostUsername(room.getHost().getUsername())
                .currentQuestionIndex(index)
                .totalQuestions(totalQuestions)
                .participantCount(participants.size())
                .serverTime(now)
                .questionStartedAt(hasQuestion ? room.getQuestionStartedAt() : null)
                .questionEndsAt(hasQuestion ? room.getQuestionEndsAt() : null)
                .remainingMs(hasQuestion ? remainingMs : null)
                .players(mapper.toParticipants(participants))
                .ranking(mapper.buildRanking(participants))
                .question(gameQuestion)
                .answeredCount(answeredCount)
                .yourAnswer(yourAnswer)
                .lastResult(lastResult)
                .yourParticipantId(participant != null ? participant.getId() : null)
                .build();

        GameOutcome outcome = new GameOutcome(pin);
        outcome.addPrivate(principal.getName(), RoomEventType.STATE_SYNC, response);
        return outcome;
    }

    public GameOutcome markConnection(String pin, Long participantId, boolean connected) {
        GameOutcome outcome = new GameOutcome(pin);
        GameRoom room = roomRepository.findByPinWithHost(pin).orElse(null);
        if (room == null) {
            return outcome;
        }
        RoomParticipant participant = participantRepository.findByIdAndRoomPin(participantId, pin).orElse(null);
        if (participant == null) {
            return outcome;
        }
        Instant now = Instant.now(clock);
        participant.setLastSeenAt(now);
        boolean changed = participant.isConnected() != connected;
        participant.setConnected(connected);
        participantRepository.save(participant);

        if (changed) {
            if (room.getStatus() == RoomStatus.LOBBY) {
                outcome.addBroadcast(RoomEventType.LOBBY_UPDATED,
                        mapper.toLobbyUpdate(room, getParticipants(room)));
            } else if (room.getStatus() == RoomStatus.QUESTION_ACTIVE
                    || room.getStatus() == RoomStatus.QUESTION_RESULT) {
                outcome.addBroadcast(RoomEventType.PLAYER_CONNECTION_UPDATED,
                        PlayerConnectionResponse.builder()
                                .participantId(participant.getId())
                                .displayName(participant.getDisplayName())
                                .connected(connected)
                                .build());
            }
        }
        return outcome;
    }

    private RoomParticipant resolveParticipant(GameRoom room, RoomPrincipal principal) {
        if (principal.getParticipantId() != null) {
            return participantRepository.findByIdAndRoomPin(principal.getParticipantId(), room.getPin())
                    .orElseThrow(() -> new GameException("PLAYER_NOT_FOUND",
                            "Jogador não pertence a esta sala"));
        }
        if (principal.getUserId() != null) {
            return participantRepository.findByRoomIdAndUserId(room.getId(), principal.getUserId())
                    .orElseThrow(() -> new GameException("PLAYER_NOT_FOUND",
                            "Você não está participando desta sala como jogador"));
        }
        throw new GameException("PLAYER_NOT_FOUND", "Jogador não pertence a esta sala");
    }

    private RoomParticipant resolveSyncParticipant(GameRoom room, List<RoomParticipant> participants,
                                                   RoomPrincipal principal) {
        if (principal.getParticipantId() != null) {
            Long participantId = principal.getParticipantId();
            return participants.stream()
                    .filter(p -> p.getId().equals(participantId))
                    .findFirst()
                    .orElseThrow(() -> new GameException("FORBIDDEN", "Jogador não pertence a esta sala"));
        }
        if (principal.getUserId() != null) {
            if (room.getHost().getId().equals(principal.getUserId())) {
                return null;
            }
            Long userId = principal.getUserId();
            return participants.stream()
                    .filter(p -> p.getUser() != null && p.getUser().getId().equals(userId))
                    .findFirst()
                    .orElseThrow(() -> new GameException("FORBIDDEN", "Você não participa desta sala"));
        }
        throw new GameException("FORBIDDEN", "Você não participa desta sala");
    }

    private GameRoom getRoom(String pin) {
        return roomRepository.findByPinWithQuizAndHost(pin)
                .orElseThrow(() -> new GameException("ROOM_NOT_FOUND",
                        "Sala não encontrada para o PIN " + pin));
    }

    private void requireHost(GameRoom room, Long hostUserId) {
        if (hostUserId == null || !room.getHost().getId().equals(hostUserId)) {
            throw new GameException("FORBIDDEN", "Apenas o host pode controlar a partida");
        }
    }

    private List<Question> getQuestions(GameRoom room) {
        return questionRepository.findByQuizIdWithOptions(room.getQuiz().getId());
    }

    private List<RoomParticipant> getParticipants(GameRoom room) {
        return participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
    }
}
