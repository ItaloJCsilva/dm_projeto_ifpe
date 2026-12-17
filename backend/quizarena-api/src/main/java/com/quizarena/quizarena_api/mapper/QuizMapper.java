package com.quizarena.quizarena_api.mapper;

import com.quizarena.quizarena_api.dto.response.AnswerOptionResponse;
import com.quizarena.quizarena_api.dto.response.QuestionResponse;
import com.quizarena.quizarena_api.dto.response.QuizDetailResponse;
import com.quizarena.quizarena_api.dto.response.QuizSummaryResponse;
import com.quizarena.quizarena_api.entity.AnswerOption;
import com.quizarena.quizarena_api.entity.Question;
import com.quizarena.quizarena_api.entity.Quiz;
import com.quizarena.quizarena_api.repository.projection.QuizSummaryProjection;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

@Component
public class QuizMapper {

    public QuizSummaryResponse toSummary(QuizSummaryProjection projection) {
        return QuizSummaryResponse.builder()
                .id(projection.getId())
                .title(projection.getTitle())
                .description(projection.getDescription())
                .visibility(projection.getVisibility())
                .ownerId(projection.getOwnerId())
                .ownerUsername(projection.getOwnerUsername())
                .questionCount(projection.getQuestionCount() != null ? projection.getQuestionCount().intValue() : 0)
                .createdAt(projection.getCreatedAt())
                .updatedAt(projection.getUpdatedAt())
                .build();
    }

    public QuizDetailResponse toDetail(Quiz quiz, List<Question> questions, boolean includeCorrectAnswers) {
        List<QuestionResponse> questionResponses = questions.stream()
                .map(question -> toQuestion(question, includeCorrectAnswers))
                .toList();

        int totalPoints = questions.stream()
                .mapToInt(Question::getPoints)
                .sum();

        return QuizDetailResponse.builder()
                .id(quiz.getId())
                .title(quiz.getTitle())
                .description(quiz.getDescription())
                .visibility(quiz.getVisibility())
                .ownerId(quiz.getOwner().getId())
                .ownerUsername(quiz.getOwner().getUsername())
                .questionCount(questionResponses.size())
                .totalPoints(totalPoints)
                .questions(questionResponses)
                .createdAt(quiz.getCreatedAt())
                .updatedAt(quiz.getUpdatedAt())
                .build();
    }

    public QuestionResponse toQuestion(Question question, boolean includeCorrectAnswers) {
        List<AnswerOptionResponse> options = question.getOptions().stream()
                .sorted(Comparator.comparingInt(AnswerOption::getPosition))
                .map(option -> toOption(option, includeCorrectAnswers))
                .toList();

        return QuestionResponse.builder()
                .id(question.getId())
                .text(question.getText())
                .type(question.getType())
                .timeLimitSeconds(question.getTimeLimitSeconds())
                .points(question.getPoints())
                .position(question.getPosition())
                .options(options)
                .createdAt(question.getCreatedAt())
                .updatedAt(question.getUpdatedAt())
                .build();
    }

    private AnswerOptionResponse toOption(AnswerOption option, boolean includeCorrectAnswers) {
        return AnswerOptionResponse.builder()
                .id(option.getId())
                .text(option.getText())
                .correct(includeCorrectAnswers ? option.isCorrect() : null)
                .position(option.getPosition())
                .build();
    }
}
