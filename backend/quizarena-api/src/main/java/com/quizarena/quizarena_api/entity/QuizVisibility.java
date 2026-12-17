package com.quizarena.quizarena_api.entity;

/**
 * Visibilidade de um quiz.
 * PUBLIC: aparece na listagem pública e pode ser consultado por qualquer usuário autenticado.
 * PRIVATE: aparece apenas para o dono e só pode ser consultado por ele.
 */
public enum QuizVisibility {
    PUBLIC,
    PRIVATE
}
