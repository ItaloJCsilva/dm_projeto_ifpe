package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.PlayerAnswer;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlayerAnswerRepository extends JpaRepository<PlayerAnswer, Long> {

    boolean existsByParticipantIdAndQuestionId(Long participantId, Long questionId);

    @EntityGraph(attributePaths = {"selectedOption", "participant"})
    @Query("SELECT a FROM PlayerAnswer a WHERE a.room.id = :roomId AND a.question.id = :questionId")
    List<PlayerAnswer> findByRoomIdAndQuestionIdWithDetails(@Param("roomId") Long roomId,
                                                             @Param("questionId") Long questionId);

    @EntityGraph(attributePaths = {"selectedOption"})
    @Query("SELECT a FROM PlayerAnswer a WHERE a.participant.id = :participantId AND a.question.id = :questionId")
    Optional<PlayerAnswer> findByParticipantIdAndQuestionIdWithOption(@Param("participantId") Long participantId,
                                                                       @Param("questionId") Long questionId);

    long countByRoomIdAndQuestionId(Long roomId, Long questionId);

    @EntityGraph(attributePaths = {"selectedOption", "participant", "question"})
    @Query("SELECT a FROM PlayerAnswer a WHERE a.room.id = :roomId ORDER BY a.question.position ASC, a.participant.joinedAt ASC")
    List<PlayerAnswer> findByRoomIdWithReportDetails(@Param("roomId") Long roomId);
}
