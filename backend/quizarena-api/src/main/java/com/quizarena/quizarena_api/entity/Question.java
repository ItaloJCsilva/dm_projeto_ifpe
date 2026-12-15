package com.quizarena.quizarena_api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "questions",
        indexes = {
                @Index(name = "idx_questions_quiz", columnList = "quiz_id"),
                @Index(name = "idx_questions_quiz_order", columnList = "quiz_id, question_order")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id", nullable = false)
    private Quiz quiz;

    @Column(name = "question_text", nullable = false, length = 500)
    private String text;

    @Enumerated(EnumType.STRING)
    @Column(name = "question_type", nullable = false, length = 30)
    private QuestionType type = QuestionType.MULTIPLE_CHOICE;

    @Column(name = "time_limit_seconds", nullable = false)
    private int timeLimitSeconds = 20;

    @Column(nullable = false)
    private int points = 1000;

    @Column(name = "question_order", nullable = false)
    private int position = 0;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<AnswerOption> options = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addOption(AnswerOption option) {
        this.options.add(option);
        option.setQuestion(this);
    }

    public void touch() {
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * Limpa as alternativas para substituição no update. O orphanRemoval
     * do relacionamento cuida da exclusão das linhas antigas.
     */
    public void clearOptions() {
        this.options.clear();
    }
}
