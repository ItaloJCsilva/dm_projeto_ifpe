package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.Question;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {

    /**
     * Carrega todas as perguntas do quiz com suas alternativas em uma única
     * consulta. Sem o EntityGraph, cada pergunta dispararia uma query extra
     * para buscar options (N+1).
     */
    @EntityGraph(attributePaths = "options")
    @Query("SELECT q FROM Question q WHERE q.quiz.id = :quizId ORDER BY q.position ASC")
    List<Question> findByQuizIdWithOptions(@Param("quizId") Long quizId);

    /**
     * Detalhe de uma pergunta do quiz, já com as alternativas carregadas.
     */
    @EntityGraph(attributePaths = "options")
    @Query("SELECT q FROM Question q WHERE q.id = :questionId AND q.quiz.id = :quizId")
    Optional<Question> findByIdAndQuizIdWithOptions(@Param("questionId") Long questionId,
                                                    @Param("quizId") Long quizId);

    /**
     * Usado para reordenação e reindexação após exclusão. Não carrega options,
     * pois apenas as posições são alteradas.
     */
    List<Question> findByQuizIdOrderByPositionAsc(Long quizId);

    long countByQuizId(Long quizId);

    /**
     * Retorna -1 quando o quiz ainda não possui perguntas.
     */
    @Query("SELECT COALESCE(MAX(q.position), -1) FROM Question q WHERE q.quiz.id = :quizId")
    int findMaxPositionByQuizId(@Param("quizId") Long quizId);
}
