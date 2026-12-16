package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.RoomParticipant;
import com.quizarena.quizarena_api.entity.RoomStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;

@Repository
public interface RoomParticipantRepository extends JpaRepository<RoomParticipant, Long> {

    List<RoomParticipant> findByRoomIdOrderByJoinedAtAscIdAsc(Long roomId);

    Optional<RoomParticipant> findByRoomIdAndUserId(Long roomId, Long userId);

    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    boolean existsByRoomIdAndNormalizedName(Long roomId, String normalizedName);

    @EntityGraph(attributePaths = {"room", "user"})
    @Query("SELECT p FROM RoomParticipant p WHERE p.id = :id")
    Optional<RoomParticipant> findByIdWithRoom(@Param("id") Long id);

    @Query("SELECT p FROM RoomParticipant p WHERE p.id = :id AND p.room.pin = :pin")
    Optional<RoomParticipant> findByIdAndRoomPin(@Param("id") Long id, @Param("pin") String pin);

    long countByRoomId(Long roomId);

    @EntityGraph(attributePaths = {"user"})
    @Query("SELECT p FROM RoomParticipant p WHERE p.room.id IN :roomIds ORDER BY p.joinedAt ASC, p.id ASC")
    List<RoomParticipant> findByRoomIdsWithUser(@Param("roomIds") Collection<Long> roomIds);

    @EntityGraph(attributePaths = {"room", "room.quiz"})
    @Query(
            value = """
                    SELECT p FROM RoomParticipant p
                    WHERE p.user.id = :userId AND p.room.status = :status
                    ORDER BY p.room.finishedAt DESC, p.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(p) FROM RoomParticipant p
                    WHERE p.user.id = :userId AND p.room.status = :status
                    """
    )
    Page<RoomParticipant> findCompletedHistory(@Param("userId") Long userId,
                                               @Param("status") RoomStatus status,
                                               Pageable pageable);

    @Query("SELECT COUNT(p) FROM RoomParticipant p WHERE p.user.id = :userId AND p.room.status = :status")
    long countCompletedMatchesByUserId(@Param("userId") Long userId, @Param("status") RoomStatus status);

    @Query("""
            SELECT COALESCE(SUM(p.correctAnswers), 0)
            FROM RoomParticipant p
            WHERE p.user.id = :userId AND p.room.status = :status
            """)
    long sumCompletedCorrectAnswersByUserId(@Param("userId") Long userId,
                                            @Param("status") RoomStatus status);
}
