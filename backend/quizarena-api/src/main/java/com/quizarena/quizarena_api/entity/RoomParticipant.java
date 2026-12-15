package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
        name = "room_participants",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_room_participant_name", columnNames = {"room_id", "normalized_name"}),
                @UniqueConstraint(name = "uk_room_participant_user", columnNames = {"room_id", "user_id"})
        },
        indexes = {
                @Index(name = "idx_room_participants_room", columnList = "room_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class RoomParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private GameRoom room;

    /**
     * Nulo para convidados (jogadores sem conta).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "display_name", nullable = false, length = 30)
    private String displayName;

    @Column(name = "normalized_name", nullable = false, length = 30)
    private String normalizedName;

    @Column(nullable = false)
    private boolean guest;

    @Column(nullable = false)
    private int score = 0;

    @Column(name = "correct_answers", nullable = false)
    private int correctAnswers = 0;

    /**
     * Soma dos tempos de resposta das perguntas acertadas. Usada como
     * critério de desempate no ranking (menor tempo vence).
     */
    @Column(name = "total_response_time_ms", nullable = false)
    private long totalResponseTimeMs = 0;

    @Column(nullable = false)
    private boolean connected = false;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    @Column(name = "last_seen_at")
    private Instant lastSeenAt;

    @PrePersist
    protected void onCreate() {
        if (this.joinedAt == null) {
            this.joinedAt = Instant.now();
        }
    }
}
