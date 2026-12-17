package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.response.*;
import com.quizarena.quizarena_api.entity.*;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class GameViewMapper {

    public ParticipantResponse toParticipant(RoomParticipant p) {
        return ParticipantResponse.builder()
                .id(p.getId())
                .displayName(p.getDisplayName())
                .guest(p.isGuest())
                .connected(p.isConnected())
                .score(p.getScore())
                .correctAnswers(p.getCorrectAnswers())
                .totalResponseTimeMs(p.getTotalResponseTimeMs())
                .build();
    }

    public List<ParticipantResponse> toParticipants(List<RoomParticipant> participants) {
        return participants.stream().map(this::toParticipant).toList();
    }

    public LobbyUpdateResponse toLobbyUpdate(GameRoom room, List<RoomParticipant> participants) {
        List<ParticipantResponse> players = toParticipants(participants);
        return LobbyUpdateResponse.builder()
                .pin(room.getPin())
                .status(room.getStatus())
                .participantCount(players.size())
                .players(players)
                .build();
    }

    public List<RankingEntryResponse> buildRanking(List<RoomParticipant> participants) {
        List<RoomParticipant> sorted = new ArrayList<>(participants);
        sorted.sort(Comparator
                .comparingInt(RoomParticipant::getScore).reversed()
                .thenComparing(Comparator.comparingInt(RoomParticipant::getCorrectAnswers).reversed())
                .thenComparingLong(RoomParticipant::getTotalResponseTimeMs)
                .thenComparing(RoomParticipant::getJoinedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(RoomParticipant::getId, Comparator.nullsLast(Comparator.naturalOrder())));

        List<RankingEntryResponse> entries = new ArrayList<>();
        for (int i = 0; i < sorted.size(); i++) {
            RoomParticipant p = sorted.get(i);
            entries.add(RankingEntryResponse.builder()
                    .rank(i + 1)
                    .participantId(p.getId())
                    .displayName(p.getDisplayName())
                    .guest(p.isGuest())
                    .score(p.getScore())
                    .correctAnswers(p.getCorrectAnswers())
                    .totalResponseTimeMs(p.getTotalResponseTimeMs())
                    .connected(p.isConnected())
                    .build());
        }
        return entries;
    }

    public RankingResponse toRanking(GameRoom room, List<RoomParticipant> participants, Instant now) {
        return RankingResponse.builder()
                .pin(room.getPin())
                .status(room.getStatus())
                .generatedAt(now)
                .entries(buildRanking(participants))
                .build();
    }

    public GameQuestionResponse toGameQuestion(Question question, int index, int totalQuestions) {
        List<GameOptionResponse> options = question.getOptions().stream()
                .sorted(Comparator.comparingInt(AnswerOption::getPosition))
                .map(option -> GameOptionResponse.builder()
                        .id(option.getId())
                        .text(option.getText())
                        .position(option.getPosition())
                        .build())
                .toList();
        return GameQuestionResponse.builder()
                .id(question.getId())
                .text(question.getText())
                .type(question.getType())
                .timeLimitSeconds(question.getTimeLimitSeconds())
                .points(question.getPoints())
                .index(index)
                .totalQuestions(totalQuestions)
                .options(options)
                .build();
    }

    public PlayerAnswerResponse toPlayerAnswer(PlayerAnswer answer) {
        if (answer == null) {
            return null;
        }
        return PlayerAnswerResponse.builder()
                .questionId(answer.getQuestion().getId())
                .selectedOptionId(answer.getSelectedOption().getId())
                .answeredAt(answer.getAnsweredAt())
                .responseTimeMs(answer.getResponseTimeMs())
                .build();
    }

    public QuestionResultResponse toQuestionResult(Question question, int index,
                                                   List<RoomParticipant> participants,
                                                   List<PlayerAnswer> answers) {
        Map<Long, PlayerAnswer> answerByParticipant = answers.stream()
                .collect(Collectors.toMap(a -> a.getParticipant().getId(), Function.identity(), (a, b) -> a));
        Map<Long, Integer> rankByParticipant = buildRanking(participants).stream()
                .collect(Collectors.toMap(RankingEntryResponse::getParticipantId, RankingEntryResponse::getRank));

        AnswerOption correctOption = question.getOptions().stream()
                .filter(AnswerOption::isCorrect)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Pergunta sem alternativa correta: " + question.getId()));

        Map<Long, Long> countByOption = answers.stream()
                .collect(Collectors.groupingBy(a -> a.getSelectedOption().getId(), Collectors.counting()));

        List<OptionAnswerCountResponse> distribution = question.getOptions().stream()
                .sorted(Comparator.comparingInt(AnswerOption::getPosition))
                .map(option -> OptionAnswerCountResponse.builder()
                        .optionId(option.getId())
                        .position(option.getPosition())
                        .correct(option.isCorrect())
                        .count(countByOption.getOrDefault(option.getId(), 0L).intValue())
                        .build())
                .toList();

        List<PlayerQuestionResultResponse> results = participants.stream()
                .map(participant -> {
                    PlayerAnswer answer = answerByParticipant.get(participant.getId());
                    return PlayerQuestionResultResponse.builder()
                            .participantId(participant.getId())
                            .displayName(participant.getDisplayName())
                            .guest(participant.isGuest())
                            .answered(answer != null)
                            .selectedOptionId(answer != null ? answer.getSelectedOption().getId() : null)
                            .correct(answer != null && answer.isCorrect())
                            .responseTimeMs(answer != null ? answer.getResponseTimeMs() : null)
                            .pointsEarned(answer != null ? answer.getPointsEarned() : 0)
                            .totalScore(participant.getScore())
                            .rank(rankByParticipant.getOrDefault(participant.getId(), 0))
                            .build();
                })
                .toList();

        return QuestionResultResponse.builder()
                .questionId(question.getId())
                .questionIndex(index)
                .correctOptionId(correctOption.getId())
                .correctOptionPosition(correctOption.getPosition())
                .totalPlayers(participants.size())
                .totalAnswered(answers.size())
                .answerDistribution(distribution)
                .results(results)
                .build();
    }
}
