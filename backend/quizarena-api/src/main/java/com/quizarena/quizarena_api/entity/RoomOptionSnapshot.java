package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "room_option_snapshots",
        indexes = @Index(name = "idx_room_option_snapshots_question", columnList = "question_snapshot_id")
)
@Getter
@Setter
@NoArgsConstructor
public class RoomOptionSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_snapshot_id", nullable = false)
    private RoomQuestionSnapshot questionSnapshot;

    @Column(name = "source_option_id", nullable = false)
    private Long sourceOptionId;

    @Column(name = "option_text", nullable = false, length = 300)
    private String text;

    @Column(name = "option_order", nullable = false)
    private int position;

    @Column(nullable = false)
    private boolean correct;
}
