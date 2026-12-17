package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.Quiz;
import com.quizarena.quizarena_api.entity.QuizVisibility;
import com.quizarena.quizarena_api.repository.projection.QuizSummaryProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface QuizRepository extends JpaRepository<Quiz, Long> {

    /**
     * Carrega o quiz e o dono em uma única consulta (to-one fetch).
     * A coleção de perguntas permanece lazy de propósito.
     */
    @EntityGraph(attributePaths = "owner")
    @Query("SELECT q FROM Quiz q WHERE q.id = :id")
    Optional<Quiz> findByIdWithOwner(@Param("id") Long id);

    /**
     * Listagem pública com busca e paginação.
     *
     * A consulta é uma projeção: não carrega entidades Quiz nem a coleção
     * questions. O total de perguntas vem de uma subquery, evitando N+1.
     */
    @Query(value = """
            SELECT q.id AS id,
                   q.title AS title,
                   q.description AS description,
                   q.visibility AS visibility,
                   o.id AS ownerId,
                   o.username AS ownerUsername,
                   (SELECT COUNT(qs.id) FROM Question qs WHERE qs.quiz = q) AS questionCount,
                   q.createdAt AS createdAt,
                   q.updatedAt AS updatedAt
            FROM Quiz q
            JOIN q.owner o
            WHERE q.visibility = :publicVisibility
              AND (:search IS NULL OR LOWER(q.title) LIKE :search OR LOWER(q.description) LIKE :search)
            """,
            countQuery = """
            SELECT COUNT(q)
            FROM Quiz q
            WHERE q.visibility = :publicVisibility
              AND (:search IS NULL OR LOWER(q.title) LIKE :search OR LOWER(q.description) LIKE :search)
            """)
    Page<QuizSummaryProjection> searchPublic(@Param("publicVisibility") QuizVisibility publicVisibility,
                                             @Param("search") String search,
                                             Pageable pageable);

    /**
     * Listagem dos quizzes do usuário autenticado, com busca, filtro de
     * visibilidade e paginação. Também usa projeção para evitar N+1.
     */
    @Query(value = """
            SELECT q.id AS id,
                   q.title AS title,
                   q.description AS description,
                   q.visibility AS visibility,
                   o.id AS ownerId,
                   o.username AS ownerUsername,
                   (SELECT COUNT(qs.id) FROM Question qs WHERE qs.quiz = q) AS questionCount,
                   q.createdAt AS createdAt,
                   q.updatedAt AS updatedAt
            FROM Quiz q
            JOIN q.owner o
            WHERE o.id = :ownerId
              AND (:visibility IS NULL OR q.visibility = :visibility)
              AND (:search IS NULL OR LOWER(q.title) LIKE :search OR LOWER(q.description) LIKE :search)
            """,
            countQuery = """
            SELECT COUNT(q)
            FROM Quiz q
            JOIN q.owner o
            WHERE o.id = :ownerId
              AND (:visibility IS NULL OR q.visibility = :visibility)
              AND (:search IS NULL OR LOWER(q.title) LIKE :search OR LOWER(q.description) LIKE :search)
            """)
    Page<QuizSummaryProjection> searchByOwner(@Param("ownerId") Long ownerId,
                                              @Param("visibility") QuizVisibility visibility,
                                              @Param("search") String search,
                                              Pageable pageable);
}
