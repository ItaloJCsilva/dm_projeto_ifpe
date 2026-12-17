package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
        name = "player_answers",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_player_answer_question", columnNames = {"participant_id", "question_id"})
        },
        indexes = {
                @Index(name = "idx_player_answers_room_question", columnList = "room_id, question_id"),
                @Index(name = "idx_player_answers_participant", columnList = "participant_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class PlayerAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private GameRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false)
    private RoomParticipant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "selected_option_id", nullable = false)
    private AnswerOption selectedOption;

    @Column(nullable = false)
    private boolean correct;

    @Column(name = "response_time_ms", nullable = false)
    private long responseTimeMs;

    @Column(name = "points_earned", nullable = false)
    private int pointsEarned;

    @Column(name = "answered_at", nullable = false, updatable = false)
    private Instant answeredAt;
}
