package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.config.GameProperties;
import com.quizarena.quizarena_api.dto.request.CreateRoomRequest;
import com.quizarena.quizarena_api.dto.request.JoinRoomRequest;
import com.quizarena.quizarena_api.dto.response.*;
import com.quizarena.quizarena_api.entity.*;
import com.quizarena.quizarena_api.exception.BusinessException;
import com.quizarena.quizarena_api.exception.ForbiddenException;
import com.quizarena.quizarena_api.exception.ResourceNotFoundException;
import com.quizarena.quizarena_api.repository.*;
import com.quizarena.quizarena_api.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class RoomService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final GameRoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;
    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final JwtService jwtService;
    private final GameProperties properties;
    private final GameViewMapper mapper;
    private final GameEventPublisher publisher;
    private final Clock clock;

    @Transactional
    public RoomResponse create(CreateRoomRequest request) {
        User current = currentUserService.getCurrentUser();
        Quiz quiz = quizRepository.findByIdWithOwner(request.getQuizId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Quiz não encontrado com id: " + request.getQuizId()));
        if (!quiz.getOwner().getId().equals(current.getId())) {
            throw new ForbiddenException("Apenas o dono do quiz pode abrir uma sala para ele");
        }
        List<Question> questions = questionRepository.findByQuizIdWithOptions(quiz.getId());
        if (questions.isEmpty()) {
            throw new BusinessException("O quiz precisa ter pelo menos uma pergunta para abrir uma sala");
        }

        GameRoom room = new GameRoom();
        room.setPin(generateUniquePin());
        room.setQuiz(quiz);
        room.setHost(userRepository.getReferenceById(current.getId()));
        room.setStatus(RoomStatus.LOBBY);
        room.setCurrentQuestionIndex(-1);
        room.setCreatedAt(Instant.now(clock));
        room = roomRepository.saveAndFlush(room);

        return toRoomResponse(room, List.of(), questions.size());
    }

    @Transactional
    public JoinRoomResponse join(String pin, JoinRoomRequest request) {
        GameRoom room = findRoom(pin);
        if (room.getStatus() == RoomStatus.CANCELLED) {
            throw new BusinessException("Esta sala foi encerrada");
        }

        User user = resolveOptionalUser();
        if (user != null && room.getHost().getId().equals(user.getId())) {
            throw new BusinessException("O host não pode entrar como jogador na própria sala");
        }

        String displayName = normalizeDisplayName(request.getDisplayName());
        String normalizedName = displayName.toLowerCase(Locale.ROOT);
        RoomParticipant participant;
        boolean created = false;

        Optional<RoomParticipant> existing = user != null
                ? participantRepository.findByRoomIdAndUserId(room.getId(), user.getId())
                : Optional.empty();

        if (existing.isPresent()) {
            participant = existing.get();
        } else {
            if (room.getStatus() != RoomStatus.LOBBY) {
                throw new BusinessException(room.getStatus() == RoomStatus.FINISHED
                        ? "A partida já foi encerrada"
                        : "A partida já está em andamento; reconecte-se com o seu token de jogador");
            }
            if (participantRepository.existsByRoomIdAndNormalizedName(room.getId(), normalizedName)) {
                throw new BusinessException("Já existe um jogador com esse nome nesta sala");
            }
            participant = new RoomParticipant();
            participant.setRoom(room);
            participant.setUser(user);
            participant.setDisplayName(displayName);
            participant.setNormalizedName(normalizedName);
            participant.setGuest(user == null);
            participant.setConnected(false);
            participant.setJoinedAt(Instant.now(clock));
            participant = participantRepository.saveAndFlush(participant);
            created = true;
        }

        long expiresIn = properties.getPlayerTokenExpirationMs();
        String subject = user != null ? user.getUsername() : "guest:" + participant.getId();
        String playerToken = jwtService.generatePlayerToken(
                participant.getId(), room.getPin(), participant.getDisplayName(),
                participant.isGuest(), subject, expiresIn);

        List<RoomParticipant> participants =
                participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
        int totalQuestions = (int) questionRepository.countByQuizId(room.getQuiz().getId());
        RoomResponse roomResponse = toRoomResponse(room, participants, totalQuestions);

        if (created && room.getStatus() == RoomStatus.LOBBY) {
            publisher.broadcastAfterCommit(room.getPin(), RoomEventType.LOBBY_UPDATED,
                    mapper.toLobbyUpdate(room, participants));
        }

        return JoinRoomResponse.builder()
                .pin(room.getPin())
                .participantId(participant.getId())
                .displayName(participant.getDisplayName())
                .guest(participant.isGuest())
                .playerToken(playerToken)
                .tokenType("Bearer")
                .expiresIn(expiresIn)
                .room(roomResponse)
                .build();
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoom(String pin) {
        GameRoom room = findRoom(pin);
        List<RoomParticipant> participants =
                participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
        int totalQuestions = (int) questionRepository.countByQuizId(room.getQuiz().getId());
        return toRoomResponse(room, participants, totalQuestions);
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> listMine() {
        Long hostId = currentUserService.getCurrentUserId();
        return roomRepository.findByHostIdOrderByCreatedAtDesc(hostId).stream()
                .map(room -> {
                    List<RoomParticipant> participants =
                            participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
                    int totalQuestions = (int) questionRepository.countByQuizId(room.getQuiz().getId());
                    return toRoomResponse(room, participants, totalQuestions);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public RankingResponse getRanking(String pin) {
        GameRoom room = findRoom(pin);
        List<RoomParticipant> participants =
                participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
        return mapper.toRanking(room, participants, Instant.now(clock));
    }

    private GameRoom findRoom(String pin) {
        return roomRepository.findByPinWithQuizAndHost(pin)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Sala não encontrada para o PIN informado"));
    }

    private RoomResponse toRoomResponse(GameRoom room, List<RoomParticipant> participants,
                                        int totalQuestions) {
        List<ParticipantResponse> players = mapper.toParticipants(participants);
        return RoomResponse.builder()
                .pin(room.getPin())
                .quizId(room.getQuiz().getId())
                .quizTitle(room.getQuiz().getTitle())
                .hostId(room.getHost().getId())
                .hostUsername(room.getHost().getUsername())
                .status(room.getStatus())
                .currentQuestionIndex(room.getCurrentQuestionIndex())
                .totalQuestions(totalQuestions)
                .participantCount(players.size())
                .players(players)
                .createdAt(room.getCreatedAt())
                .startedAt(room.getStartedAt())
                .finishedAt(room.getFinishedAt())
                .build();
    }

    private String generateUniquePin() {
        for (int attempt = 0; attempt < 20; attempt++) {
            String pin = String.valueOf(100000 + RANDOM.nextInt(900000));
            if (!roomRepository.existsByPin(pin)) {
                return pin;
            }
        }
        throw new BusinessException("Não foi possível gerar um PIN único; tente novamente");
    }

    private String normalizeDisplayName(String displayName) {
        String normalized = displayName == null ? "" : displayName.trim();
        if (normalized.length() < 2 || normalized.length() > 30) {
            throw new BusinessException("Nome de exibição deve ter entre 2 e 30 caracteres");
        }
        return normalized;
    }

    private User resolveOptionalUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl details) {
            return userRepository.findById(details.getUser().getId()).orElse(null);
        }
        return null;
    }
}
