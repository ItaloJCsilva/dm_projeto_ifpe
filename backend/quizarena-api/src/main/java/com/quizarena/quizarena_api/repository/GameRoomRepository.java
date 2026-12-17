package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.GameRoom;
import com.quizarena.quizarena_api.entity.RoomStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface GameRoomRepository extends JpaRepository<GameRoom, Long> {

    @EntityGraph(attributePaths = {"quiz", "host"})
    @Query("SELECT r FROM GameRoom r WHERE r.pin = :pin")
    Optional<GameRoom> findByPinWithQuizAndHost(@Param("pin") String pin);

    @EntityGraph(attributePaths = {"host"})
    @Query("SELECT r FROM GameRoom r WHERE r.pin = :pin")
    Optional<GameRoom> findByPinWithHost(@Param("pin") String pin);

    boolean existsByPin(String pin);

    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE GameRoom r
            SET r.progressAwarded = true
            WHERE r.id = :id AND r.status = :status AND r.progressAwarded = false
            """)
    int claimProgressAward(@Param("id") Long id, @Param("status") RoomStatus status);

    @EntityGraph(attributePaths = {"quiz", "host"})
    List<GameRoom> findByHostIdOrderByCreatedAtDesc(Long hostId);

    @EntityGraph(attributePaths = "quiz")
    List<GameRoom> findByQuizIdAndStatusOrderByFinishedAtDesc(Long quizId, RoomStatus status);

    @EntityGraph(attributePaths = "quiz")
    @Query("""
            SELECT DISTINCT r
            FROM GameRoom r
            JOIN RoomParticipant p ON p.room = r
            WHERE p.user.id = :userId
              AND r.status = :status
              AND r.progressAwarded = false
            ORDER BY r.finishedAt ASC
            """)
    List<GameRoom> findUnprocessedFinishedGamesForUser(@Param("userId") Long userId,
                                                        @Param("status") RoomStatus status);

    boolean existsByQuizIdAndStatusIn(Long quizId, Collection<RoomStatus> statuses);

    @Query("SELECT r FROM GameRoom r WHERE r.status IN :statuses")
    List<GameRoom> findAllByStatusIn(@Param("statuses") Collection<RoomStatus> statuses);
}
