package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "room_question_snapshots",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_room_question_snapshot",
                columnNames = {"room_id", "source_question_id"}
        ),
        indexes = @Index(name = "idx_room_question_snapshots_room", columnList = "room_id")
)
@Getter
@Setter
@NoArgsConstructor
public class RoomQuestionSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private GameRoom room;

    @Column(name = "source_question_id", nullable = false)
    private Long sourceQuestionId;

    @Column(name = "question_text", nullable = false, length = 500)
    private String text;

    @Enumerated(EnumType.STRING)
    @Column(name = "question_type", nullable = false, length = 30)
    private QuestionType type;

    @Column(name = "time_limit_seconds", nullable = false)
    private int timeLimitSeconds;

    @Column(nullable = false)
    private int points;

    @Column(name = "question_order", nullable = false)
    private int position;

    @OneToMany(mappedBy = "questionSnapshot", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<RoomOptionSnapshot> options = new ArrayList<>();

    public void addOption(RoomOptionSnapshot option) {
        options.add(option);
        option.setQuestionSnapshot(this);
    }
}
