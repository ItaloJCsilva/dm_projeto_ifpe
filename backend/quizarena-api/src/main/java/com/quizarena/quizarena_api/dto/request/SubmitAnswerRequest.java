package com.quizarena.quizarena_api.dto.request;

import lombok.*;

/** Payload recebido via STOMP em /app/rooms/{pin}/answer. */
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class SubmitAnswerRequest {
    private Long optionId;
    /** Opcional. Quando informado, precisa ser o ID da pergunta atual. */
    private Long questionId;
}
