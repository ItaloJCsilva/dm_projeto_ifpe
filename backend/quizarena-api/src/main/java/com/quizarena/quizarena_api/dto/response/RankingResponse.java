package com.quizarena.quizarena_api.dto.response;

import com.quizarena.quizarena_api.entity.RoomStatus;
import lombok.*;
import java.time.Instant;
import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RankingResponse {
    private String pin;
    private RoomStatus status;
    private Instant generatedAt;
    private List<RankingEntryResponse> entries;
}
