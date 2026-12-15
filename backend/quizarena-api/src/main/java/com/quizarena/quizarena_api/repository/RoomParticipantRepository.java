package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.RoomParticipant;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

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
}
