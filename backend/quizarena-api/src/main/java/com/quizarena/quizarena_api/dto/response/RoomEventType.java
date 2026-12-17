package com.quizarena.quizarena_api.dto.response;

public enum RoomEventType {
    LOBBY_UPDATED,
    GAME_STARTED,
    QUESTION_STARTED,
    ANSWER_COUNT_UPDATED,
    QUESTION_ENDED,
    RANKING_UPDATED,
    GAME_FINISHED,
    ROOM_CANCELLED,
    PLAYER_CONNECTION_UPDATED,
    STATE_SYNC,
    ANSWER_ACCEPTED,
    ERROR
}
