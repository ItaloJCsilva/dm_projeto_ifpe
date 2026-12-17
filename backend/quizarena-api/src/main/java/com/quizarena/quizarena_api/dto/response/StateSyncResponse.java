package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.RoomStatus;
import lombok.*;
import java.time.Instant;
import java.util.List;

/** Snapshot completo enviado ao jogador/host ao reconectar (ou ao pedir sync). */
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class StateSyncResponse {
    private String pin;
    private RoomStatus status;
    private Long quizId;
    private String quizTitle;
    private String hostUsername;
    private int currentQuestionIndex;
    private int totalQuestions;
    private int participantCount;
    private Instant serverTime;
    private Long remainingMs;
    private Instant questionStartedAt;
    private Instant questionEndsAt;
    private List<ParticipantResponse> players;
    private List<RankingEntryResponse> ranking;
    private GameQuestionResponse question;
    private int answeredCount;
    private PlayerAnswerResponse yourAnswer;
    private QuestionResultResponse lastResult;
    private Long yourParticipantId;
}
