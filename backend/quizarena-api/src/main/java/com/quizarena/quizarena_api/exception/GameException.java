package com.quizarena.quizarena_api.exception;

import lombok.Getter;

@Getter
public class GameException extends RuntimeException {

    private final String code;

    public GameException(String code, String message) {
        super(message);
        this.code = code;
    }
}
