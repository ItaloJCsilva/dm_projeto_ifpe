package com.quizarena.quizarena_api.entity;

import java.util.Collection;
import java.util.List;

public enum RoomStatus {
    LOBBY,
    QUESTION_ACTIVE,
    QUESTION_RESULT,
    FINISHED,
    CANCELLED;

    /**
     * Status em que a sala ainda está em andamento e, portanto, o quiz
     * associado não deve ser alterado ou excluído.
     */
    public static final Collection<RoomStatus> ACTIVE_STATUSES =
            List.of(LOBBY, QUESTION_ACTIVE, QUESTION_RESULT);
}
