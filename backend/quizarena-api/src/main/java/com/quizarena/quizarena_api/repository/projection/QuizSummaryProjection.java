package com.quizarena.quizarena_api.repository.projection;

import com.quizarena.quizarena_api.entity.QuizVisibility;

import java.time.LocalDateTime;

/**
 * Projeção usada na listagem de quizzes.
 *
 * O questionCount é calculado por subquery na própria consulta SQL, evitando
 * que o serviço acesse quiz.getQuestions().size() e provoque N+1.
 */
public interface QuizSummaryProjection {

    Long getId();

    String getTitle();

    String getDescription();

    QuizVisibility getVisibility();

    Long getOwnerId();

    String getOwnerUsername();

    Long getQuestionCount();

    LocalDateTime getCreatedAt();

    LocalDateTime getUpdatedAt();
}
