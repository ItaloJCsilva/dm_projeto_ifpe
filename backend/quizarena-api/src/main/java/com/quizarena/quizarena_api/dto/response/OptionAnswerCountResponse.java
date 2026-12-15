package com.quizarena.quizarena_api.dto.response;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class OptionAnswerCountResponse {
    private Long optionId;
    private int position;
    private boolean correct;
    private int count;
}
