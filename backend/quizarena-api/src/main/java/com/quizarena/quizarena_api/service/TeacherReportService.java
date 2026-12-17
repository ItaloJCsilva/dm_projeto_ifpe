package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.response.*;
import com.quizarena.quizarena_api.entity.*;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import com.quizarena.quizarena_api.repository.PlayerAnswerRepository;
import com.quizarena.quizarena_api.repository.QuestionRepository;
import com.quizarena.quizarena_api.repository.RoomParticipantRepository;
import com.quizarena.quizarena_api.repository.RoomQuestionSnapshotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeacherReportService {

    private final QuizService quizService;
    private final GameRoomRepository roomRepository;
    private final RoomParticipantRepository participantRepository;
    private final PlayerAnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final RoomQuestionSnapshotRepository snapshotRepository;
    private final GameViewMapper gameViewMapper;

    public TeacherReportResponse getReport(Long quizId) {
        ReportContext context = loadContext(quizId);
        List<TeacherReportRoomResponse> matches = context.rooms().stream()
                .map(room -> mapRoom(context, room))
                .toList();
        long participantCount = matches.stream()
                .mapToLong(TeacherReportRoomResponse::participantCount)
                .sum();
        double scoreTotal = matches.stream()
                .mapToDouble(match -> match.averageScore() * match.participantCount())
                .sum();
        double averageScore = participantCount == 0 ? 0 : scoreTotal / participantCount;

        return new TeacherReportResponse(
                context.quiz().getId(),
                context.quiz().getTitle(),
                Instant.now(),
                matches.size(),
                participantCount,
                averageScore,
                matches);
    }

    public String exportCsv(Long quizId) {
        ReportContext context = loadContext(quizId);
        StringBuilder csv = new StringBuilder("\uFEFF");
        appendRow(csv,
                "quiz_id", "quiz_title", "room_pin", "finished_at", "participant_id",
                "display_name", "guest", "rank", "total_score", "correct_answers",
                "question_number", "question_text", "answered", "selected_option",
                "correct_option", "is_correct", "response_time_ms", "points_earned");

        for (GameRoom room : context.rooms()) {
            List<ReportQuestion> questions = questionsFor(room, context);
            List<RoomParticipant> participants =
                    participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
            Map<Long, Integer> ranks = ranks(participants);
            List<PlayerAnswer> answers = answerRepository.findByRoomIdWithReportDetails(room.getId());
            Map<AnswerKey, PlayerAnswer> answersByKey = answers.stream()
                    .collect(Collectors.toMap(
                            answer -> new AnswerKey(
                                    answer.getParticipant().getId(),
                                    answer.getQuestion().getId()),
                            Function.identity(),
                            (first, ignored) -> first));

            for (RoomParticipant participant : participants) {
                for (int questionIndex = 0; questionIndex < questions.size(); questionIndex++) {
                    ReportQuestion question = questions.get(questionIndex);
                    PlayerAnswer answer = answersByKey.get(
                            new AnswerKey(participant.getId(), question.id()));
                    String correctOption = question.options().stream()
                            .filter(ReportOption::correct)
                            .map(ReportOption::text)
                            .findFirst()
                            .orElse("");

                    appendRow(csv,
                            String.valueOf(context.quiz().getId()),
                            room.getQuizTitleSnapshot() == null
                                    ? context.quiz().getTitle()
                                    : room.getQuizTitleSnapshot(),
                            room.getPin(),
                            String.valueOf(room.getFinishedAt()),
                            String.valueOf(participant.getId()),
                            participant.getDisplayName(),
                            String.valueOf(participant.isGuest()),
                            String.valueOf(ranks.getOrDefault(participant.getId(), 0)),
                            String.valueOf(participant.getScore()),
                            String.valueOf(participant.getCorrectAnswers()),
                            String.valueOf(questionIndex + 1),
                            question.text(),
                            String.valueOf(answer != null),
                            answer == null ? "" : answer.getSelectedOption().getText(),
                            correctOption,
                            answer == null ? "" : String.valueOf(answer.isCorrect()),
                            answer == null ? "" : String.valueOf(answer.getResponseTimeMs()),
                            answer == null ? "" : String.valueOf(answer.getPointsEarned()));
                }
            }
        }

        return csv.toString();
    }

    private ReportContext loadContext(Long quizId) {
        Quiz quiz = quizService.getOwnedQuiz(quizId);
        List<GameRoom> rooms = roomRepository.findByQuizIdAndStatusOrderByFinishedAtDesc(
                quizId, RoomStatus.FINISHED);
        List<Question> questions = questionRepository.findByQuizIdWithOptions(quizId);
        List<Long> roomIds = rooms.stream().map(GameRoom::getId).toList();
        Map<Long, List<RoomQuestionSnapshot>> snapshotsByRoom = roomIds.isEmpty()
                ? Map.of()
                : snapshotRepository.findByRoomIdsWithOptions(roomIds).stream()
                        .collect(Collectors.groupingBy(snapshot -> snapshot.getRoom().getId()));
        return new ReportContext(quiz, rooms, questions, snapshotsByRoom);
    }

    private TeacherReportRoomResponse mapRoom(ReportContext context, GameRoom room) {
        List<ReportQuestion> questions = questionsFor(room, context);
        List<RoomParticipant> participants =
                participantRepository.findByRoomIdOrderByJoinedAtAscIdAsc(room.getId());
        List<PlayerAnswer> answers = answerRepository.findByRoomIdWithReportDetails(room.getId());
        Map<Long, List<PlayerAnswer>> answersByQuestion = answers.stream()
                .collect(Collectors.groupingBy(answer -> answer.getQuestion().getId()));
        Map<Long, Long> answerCountsByParticipant = answers.stream()
                .collect(Collectors.groupingBy(
                        answer -> answer.getParticipant().getId(),
                        Collectors.counting()));
        Map<Long, Integer> ranks = ranks(participants);
        List<TeacherReportPlayerResponse> players = participants.stream()
                .map(participant -> new TeacherReportPlayerResponse(
                        participant.getId(),
                        participant.getDisplayName(),
                        participant.isGuest(),
                        ranks.getOrDefault(participant.getId(), 0),
                        participant.getScore(),
                        participant.getCorrectAnswers(),
                        participant.getTotalResponseTimeMs(),
                        answerCountsByParticipant.getOrDefault(participant.getId(), 0L)))
                .toList();

        List<TeacherReportQuestionResponse> questionReports = questions.stream()
                .map(question -> mapQuestion(
                        question,
                        answersByQuestion.getOrDefault(question.id(), List.of())))
                .toList();
        double averageScore = participants.isEmpty()
                ? 0
                : participants.stream().mapToInt(RoomParticipant::getScore).average().orElse(0);

        return new TeacherReportRoomResponse(
                room.getPin(),
                room.getQuizTitleSnapshot() == null
                        ? room.getQuiz().getTitle()
                        : room.getQuizTitleSnapshot(),
                room.getFinishedAt(),
                participants.size(),
                averageScore,
                players,
                questionReports);
    }

    private TeacherReportQuestionResponse mapQuestion(ReportQuestion question, List<PlayerAnswer> answers) {
        long correctAnswers = answers.stream().filter(PlayerAnswer::isCorrect).count();
        double accuracy = answers.isEmpty() ? 0 : correctAnswers * 100.0 / answers.size();
        long averageResponseTime = answers.isEmpty()
                ? 0
                : Math.round(answers.stream().mapToLong(PlayerAnswer::getResponseTimeMs).average().orElse(0));
        Map<Long, Long> countsByOption = answers.stream()
                .collect(Collectors.groupingBy(
                        answer -> answer.getSelectedOption().getId(),
                        Collectors.counting()));
        List<TeacherReportOptionResponse> options = question.options().stream()
                .sorted(Comparator.comparingInt(ReportOption::position))
                .map(option -> new TeacherReportOptionResponse(
                        option.id(),
                        option.text(),
                        option.position(),
                        option.correct(),
                        countsByOption.getOrDefault(option.id(), 0L)))
                .toList();

        return new TeacherReportQuestionResponse(
                question.id(),
                question.position(),
                question.text(),
                question.timeLimitSeconds(),
                answers.size(),
                correctAnswers,
                accuracy,
                averageResponseTime,
                options);
    }

    private List<ReportQuestion> questionsFor(GameRoom room, ReportContext context) {
        List<RoomQuestionSnapshot> snapshots = context.snapshotsByRoom().get(room.getId());
        if (snapshots != null && !snapshots.isEmpty()) {
            return snapshots.stream()
                    .map(snapshot -> new ReportQuestion(
                            snapshot.getSourceQuestionId(),
                            snapshot.getPosition(),
                            snapshot.getText(),
                            snapshot.getTimeLimitSeconds(),
                            snapshot.getOptions().stream()
                                    .map(option -> new ReportOption(
                                            option.getSourceOptionId(),
                                            option.getText(),
                                            option.getPosition(),
                                            option.isCorrect()))
                                    .toList()))
                    .toList();
        }

        return context.currentQuestions().stream()
                .map(question -> new ReportQuestion(
                        question.getId(),
                        question.getPosition(),
                        question.getText(),
                        question.getTimeLimitSeconds(),
                        question.getOptions().stream()
                                .map(option -> new ReportOption(
                                        option.getId(),
                                        option.getText(),
                                        option.getPosition(),
                                        option.isCorrect()))
                                .toList()))
                .toList();
    }

    private Map<Long, Integer> ranks(List<RoomParticipant> participants) {
        return gameViewMapper.buildRanking(participants).stream()
                .collect(Collectors.toMap(
                        RankingEntryResponse::getParticipantId,
                        RankingEntryResponse::getRank));
    }

    private void appendRow(StringBuilder csv, String... values) {
        for (int index = 0; index < values.length; index++) {
            if (index > 0) {
                csv.append(',');
            }
            String value = values[index] == null ? "" : values[index];
            // Spreadsheet applications must not evaluate user-controlled cells as formulas.
            if (value.matches("^\\s*[=+\\-@].*")) {
                value = "'" + value;
            }
            csv.append('"').append(value.replace("\"", "\"\"")).append('"');
        }
        csv.append("\r\n");
    }

    private record ReportContext(
            Quiz quiz,
            List<GameRoom> rooms,
            List<Question> currentQuestions,
            Map<Long, List<RoomQuestionSnapshot>> snapshotsByRoom
    ) {
    }

    private record AnswerKey(Long participantId, Long questionId) {
    }

    private record ReportQuestion(
            Long id,
            int position,
            String text,
            int timeLimitSeconds,
            List<ReportOption> options
    ) {
    }

    private record ReportOption(Long id, String text, int position, boolean correct) {
    }
}
