package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.RoomStatus;
import lombok.*;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class LobbyUpdateResponse {
    private String pin;
    private RoomStatus status;
    private int participantCount;
    private List<ParticipantResponse> players;
}
