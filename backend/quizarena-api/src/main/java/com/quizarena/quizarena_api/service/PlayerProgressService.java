package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.response.AchievementResponse;
import com.quizarena.quizarena_api.dto.response.PageResponse;
import com.quizarena.quizarena_api.dto.response.PlayerHistoryResponse;
import com.quizarena.quizarena_api.dto.response.ProfileProgressResponse;
import com.quizarena.quizarena_api.dto.response.RankingEntryResponse;
import com.quizarena.quizarena_api.entity.AchievementCode;
import com.quizarena.quizarena_api.entity.GameRoom;
import com.quizarena.quizarena_api.entity.RoomParticipant;
import com.quizarena.quizarena_api.entity.RoomQuestionSnapshot;
import com.quizarena.quizarena_api.entity.RoomStatus;
import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.entity.UserAchievement;
import com.quizarena.quizarena_api.exception.ResourceNotFoundException;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import com.quizarena.quizarena_api.repository.QuestionRepository;
import com.quizarena.quizarena_api.repository.RoomParticipantRepository;
import com.quizarena.quizarena_api.repository.RoomQuestionSnapshotRepository;
import com.quizarena.quizarena_api.repository.UserAchievementRepository;
import com.quizarena.quizarena_api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PlayerProgressService {

    private static final long MATCH_COMPLETION_XP = 10;
    private static final long CORRECT_ANSWER_XP = 5;

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;
    private final UserAchievementRepository achievementRepository;
    private final RoomParticipantRepository participantRepository;
    private final GameRoomRepository roomRepository;
    private final RoomQuestionSnapshotRepository snapshotRepository;
    private final QuestionRepository questionRepository;
    private final GameViewMapper gameViewMapper;

    public ProfileProgressResponse getCurrentProgress() {
        Long userId = currentUserService.getCurrentUserId();
        reconcileExistingMatches(userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));
        List<AchievementResponse> achievements = achievementRepository
                .findByUserIdOrderByEarnedAtDesc(userId)
                .stream()
                .map(achievement -> new AchievementResponse(
                        achievement.getCode(),
                        achievement.getCode().getName(),
                        achievement.getCode().getDescription(),
                        achievement.getEarnedAt()))
                .toList();

        return new ProfileProgressResponse(
                user.getExperiencePoints(),
                participantRepository.countCompletedMatchesByUserId(userId, RoomStatus.FINISHED),
                participantRepository.sumCompletedCorrectAnswersByUserId(userId, RoomStatus.FINISHED),
                achievements);
    }

    public PageResponse<PlayerHistoryResponse> getCurrentHistory(Pageable pageable) {
        Long userId = currentUserService.getCurrentUserId();
        reconcileExistingMatches(userId);

        Page<RoomParticipant> page = participantRepository.findCompletedHistory(
                userId, RoomStatus.FINISHED, pageable);
        List<Long> roomIds = page.getContent().stream()
                .map(participant -> participant.getRoom().getId())
                .distinct()
                .toList();
        Map<Long, RoomRanking> rankingsByRoom = rankingsByRoom(roomIds);
        List<RoomQuestionSnapshot> snapshots = roomIds.isEmpty()
                ? List.of()
                : snapshotRepository.findByRoomIdsWithOptions(roomIds);
        Map<Long, Long> questionCountsByRoom = snapshots.stream()
                .collect(Collectors.groupingBy(
                        snapshot -> snapshot.getRoom().getId(),
                        Collectors.counting()));
        Map<Long, Long> questionCounts = new HashMap<>();

        return PageResponse.from(page.map(participant -> {
            GameRoom room = participant.getRoom();
            Long totalQuestions = questionCountsByRoom.get(room.getId());
            if (totalQuestions == null) {
                totalQuestions = questionCounts.computeIfAbsent(
                        room.getQuiz().getId(), questionRepository::countByQuizId);
            }
            RoomRanking roomRanking = rankingsByRoom.get(room.getId());
            int rank = roomRanking == null ? 0 : roomRanking.ranks()
                    .getOrDefault(participant.getId(), 0);

            return new PlayerHistoryResponse(
                    room.getPin(),
                    room.getQuiz().getId(),
                    room.getQuizTitleSnapshot() == null
                            ? room.getQuiz().getTitle()
                            : room.getQuizTitleSnapshot(),
                    room.getFinishedAt(),
                    participant.getScore(),
                    participant.getCorrectAnswers(),
                    totalQuestions,
                    rank,
                    roomRanking == null ? 0 : roomRanking.participantCount(),
                    xpFor(participant.getCorrectAnswers()));
        }));
    }

    public void awardCompletedMatch(GameRoom room, List<RoomParticipant> participants, int totalQuestions) {
        if (room.getStatus() != RoomStatus.FINISHED
                || roomRepository.claimProgressAward(room.getId(), RoomStatus.FINISHED) != 1) {
            return;
        }
        room.setProgressAwarded(true);

        Map<Long, Integer> ranks = gameViewMapper.buildRanking(participants).stream()
                .collect(Collectors.toMap(
                        RankingEntryResponse::getParticipantId,
                        RankingEntryResponse::getRank));

        List<RoomParticipant> awardOrder = participants.stream()
                .sorted(Comparator.comparing(
                        participant -> participant.getUser() == null
                                ? Long.MAX_VALUE
                                : participant.getUser().getId()))
                .toList();
        for (RoomParticipant participant : awardOrder) {
            if (participant.isGuest() || participant.getUser() == null) {
                continue;
            }

            Long userId = participant.getUser().getId();
            User user = userRepository.findByIdForUpdate(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Usuário do participante não encontrado"));
            user.setExperiencePoints(Math.addExact(
                    user.getExperiencePoints(), xpFor(participant.getCorrectAnswers())));
            userRepository.saveAndFlush(user);

            long completedMatches = participantRepository.countCompletedMatchesByUserId(
                    userId, RoomStatus.FINISHED);
            long totalCorrectAnswers = participantRepository.sumCompletedCorrectAnswersByUserId(
                    userId, RoomStatus.FINISHED);

            if (completedMatches == 1) {
                award(user, AchievementCode.FIRST_MATCH);
            }
            if (completedMatches >= 10) {
                award(user, AchievementCode.TEN_MATCHES);
            }
            if (totalCorrectAnswers >= 50) {
                award(user, AchievementCode.FIFTY_CORRECT);
            }
            if (Objects.equals(ranks.get(participant.getId()), 1)) {
                award(user, AchievementCode.FIRST_WIN);
            }
            if (totalQuestions > 0 && participant.getCorrectAnswers() == totalQuestions) {
                award(user, AchievementCode.PERFECT_GAME);
            }
        }

    }

    private void reconcileExistingMatches(Long userId) {
        List<GameRoom> unprocessedRooms = roomRepository.findUnprocessedFinishedGamesForUser(
                userId, RoomStatus.FINISHED);
        for (GameRoom room : unprocessedRooms) {
            List<RoomParticipant> participants =
                    participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
            long questionCount = snapshotRepository.countByRoomId(room.getId());
            if (questionCount == 0) {
                questionCount = questionRepository.countByQuizId(room.getQuiz().getId());
            }
            int totalQuestions = Math.toIntExact(questionCount);
            awardCompletedMatch(room, participants, totalQuestions);
        }
    }

    private Map<Long, RoomRanking> rankingsByRoom(Collection<Long> roomIds) {
        if (roomIds.isEmpty()) {
            return Map.of();
        }

        Map<Long, List<RoomParticipant>> participantsByRoom = participantRepository
                .findByRoomIdsWithUser(roomIds)
                .stream()
                .collect(Collectors.groupingBy(participant -> participant.getRoom().getId()));
        Map<Long, RoomRanking> result = new HashMap<>();

        participantsByRoom.forEach((roomId, participants) -> {
            Map<Long, Integer> ranks = gameViewMapper.buildRanking(participants).stream()
                    .collect(Collectors.toMap(
                            RankingEntryResponse::getParticipantId,
                            RankingEntryResponse::getRank));
            result.put(roomId, new RoomRanking(ranks, participants.size()));
        });

        return result;
    }

    private void award(User user, AchievementCode code) {
        if (achievementRepository.existsByUserIdAndCode(user.getId(), code)) {
            return;
        }

        UserAchievement achievement = new UserAchievement();
        achievement.setUser(user);
        achievement.setCode(code);
        achievementRepository.save(achievement);
    }

    private long xpFor(int correctAnswers) {
        return MATCH_COMPLETION_XP + (long) correctAnswers * CORRECT_ANSWER_XP;
    }

    private record RoomRanking(Map<Long, Integer> ranks, int participantCount) {
    }
}
