package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.RoomStatus;
import lombok.*;
import java.time.Instant;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomResponse {
    private String pin;
    private Long quizId;
    private String quizTitle;
    private Long hostId;
    private String hostUsername;
    private RoomStatus status;
    private int currentQuestionIndex;
    private int totalQuestions;
    private int participantCount;
    private List<ParticipantResponse> players;
    private Instant createdAt;
    private Instant startedAt;
    private Instant finishedAt;
}
