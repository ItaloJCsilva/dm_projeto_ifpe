package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.RoomQuestionSnapshot;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface RoomQuestionSnapshotRepository extends JpaRepository<RoomQuestionSnapshot, Long> {

    @EntityGraph(attributePaths = "options")
    @Query("SELECT q FROM RoomQuestionSnapshot q WHERE q.room.id = :roomId ORDER BY q.position ASC")
    List<RoomQuestionSnapshot> findByRoomIdWithOptions(@Param("roomId") Long roomId);

    long countByRoomId(Long roomId);

    @EntityGraph(attributePaths = "options")
    @Query("SELECT q FROM RoomQuestionSnapshot q WHERE q.room.id IN :roomIds ORDER BY q.room.id, q.position ASC")
    List<RoomQuestionSnapshot> findByRoomIdsWithOptions(@Param("roomIds") Collection<Long> roomIds);
}
