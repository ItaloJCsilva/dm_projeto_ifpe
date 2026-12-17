package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
        name = "game_rooms",
        indexes = {
                @Index(name = "idx_game_rooms_host", columnList = "host_id"),
                @Index(name = "idx_game_rooms_quiz", columnList = "quiz_id"),
                @Index(name = "idx_game_rooms_status", columnList = "status")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class GameRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 6)
    private String pin;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id", nullable = false)
    private Quiz quiz;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RoomStatus status = RoomStatus.LOBBY;

    /**
     * Índice da pergunta atual em relação à ordem do quiz. Fica -1 no lobby.
     */
    @Column(name = "current_question_index", nullable = false)
    private int currentQuestionIndex = -1;

    @Column(name = "question_started_at")
    private Instant questionStartedAt;

    @Column(name = "question_ends_at")
    private Instant questionEndsAt;

    @Column(name = "reveal_ends_at")
    private Instant revealEndsAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "quiz_title_snapshot", length = 150)
    private String quizTitleSnapshot;

    @Column(name = "progress_awarded", nullable = false)
    private boolean progressAwarded = false;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
