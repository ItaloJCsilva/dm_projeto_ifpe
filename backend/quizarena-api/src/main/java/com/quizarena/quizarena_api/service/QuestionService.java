package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.request.AnswerOptionRequest;
import com.quizarena.quizarena_api.dto.request.QuestionRequest;
import com.quizarena.quizarena_api.dto.request.ReorderQuestionsRequest;
import com.quizarena.quizarena_api.dto.response.QuestionResponse;
import com.quizarena.quizarena_api.entity.AnswerOption;
import com.quizarena.quizarena_api.entity.Question;
import com.quizarena.quizarena_api.entity.QuestionType;
import com.quizarena.quizarena_api.entity.Quiz;
import com.quizarena.quizarena_api.entity.RoomStatus;
import com.quizarena.quizarena_api.exception.BusinessException;
import com.quizarena.quizarena_api.exception.ResourceNotFoundException;
import com.quizarena.quizarena_api.mapper.QuizMapper;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import com.quizarena.quizarena_api.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final QuizService quizService;
    private final QuizMapper quizMapper;
    private final GameRoomRepository gameRoomRepository;

    @Transactional
    public QuestionResponse create(Long quizId, QuestionRequest request) {
        Quiz quiz = quizService.getOwnedQuiz(quizId);
        ensureQuizEditable(quizId);
        validateQuestion(request);

        Question question = new Question();
        applyRequest(question, request);
        question.setQuiz(quiz);
        question.setPosition(questionRepository.findMaxPositionByQuizId(quizId) + 1);

        question = questionRepository.save(question);
        quiz.touch();
        questionRepository.flush();

        return quizMapper.toQuestion(question, true);
    }

    @Transactional
    public QuestionResponse update(Long quizId, Long questionId, QuestionRequest request) {
        Quiz quiz = quizService.getOwnedQuiz(quizId);
        ensureQuizEditable(quizId);
        Question question = findQuestion(quizId, questionId);
        validateQuestion(request);

        applyRequest(question, request);
        quiz.touch();
        questionRepository.flush();

        return quizMapper.toQuestion(question, true);
    }

    @Transactional
    public void delete(Long quizId, Long questionId) {
        Quiz quiz = quizService.getOwnedQuiz(quizId);
        ensureQuizEditable(quizId);
        Question question = findQuestion(quizId, questionId);

        questionRepository.delete(question);
        questionRepository.flush();

        reindexPositions(quizId);
        quiz.touch();
    }

    @Transactional
    public List<QuestionResponse> reorder(Long quizId, ReorderQuestionsRequest request) {
        Quiz quiz = quizService.getOwnedQuiz(quizId);
        ensureQuizEditable(quizId);

        List<Question> questions = questionRepository.findByQuizIdOrderByPositionAsc(quizId);
        List<Long> ids = request.getQuestionIds();

        if (ids.size() != questions.size()) {
            throw new BusinessException("A lista deve conter todos os IDs de perguntas do quiz");
        }

        Set<Long> uniqueIds = new HashSet<>(ids);
        if (uniqueIds.size() != ids.size()) {
            throw new BusinessException("A lista contém IDs de perguntas duplicados");
        }

        Map<Long, Question> questionsById = questions.stream()
                .collect(Collectors.toMap(Question::getId, question -> question));

        for (int index = 0; index < ids.size(); index++) {
            Question question = questionsById.get(ids.get(index));
            if (question == null) {
                throw new BusinessException("A pergunta " + ids.get(index) + " não pertence a este quiz");
            }
            question.setPosition(index);
        }

        quiz.touch();
        questionRepository.flush();

        List<Question> reordered = questionRepository.findByQuizIdWithOptions(quizId);
        return reordered.stream()
                .map(question -> quizMapper.toQuestion(question, true))
                .toList();
    }

    public List<QuestionResponse> list(Long quizId) {
        quizService.getOwnedQuiz(quizId);
        return questionRepository.findByQuizIdWithOptions(quizId).stream()
                .map(question -> quizMapper.toQuestion(question, true))
                .toList();
    }

    public QuestionResponse get(Long quizId, Long questionId) {
        quizService.getOwnedQuiz(quizId);
        Question question = findQuestion(quizId, questionId);
        return quizMapper.toQuestion(question, true);
    }

    private Question findQuestion(Long quizId, Long questionId) {
        return questionRepository.findByIdAndQuizIdWithOptions(questionId, quizId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Pergunta não encontrada com id: " + questionId + " no quiz " + quizId));
    }

    private void ensureQuizEditable(Long quizId) {
        if (gameRoomRepository.existsByQuizIdAndStatusIn(quizId, RoomStatus.ACTIVE_STATUSES)) {
            throw new BusinessException("Não é possível alterar as perguntas enquanto houver uma partida em andamento");
        }
    }

    private void reindexPositions(Long quizId) {
        List<Question> remaining = questionRepository.findByQuizIdOrderByPositionAsc(quizId);
        for (int index = 0; index < remaining.size(); index++) {
            remaining.get(index).setPosition(index);
        }
        questionRepository.flush();
    }

    private void applyRequest(Question question, QuestionRequest request) {
        question.setText(request.getText().trim());
        question.setType(request.getType());
        question.setTimeLimitSeconds(request.getTimeLimitSeconds() != null ? request.getTimeLimitSeconds() : 20);
        question.setPoints(request.getPoints() != null ? request.getPoints() : 1000);

        question.clearOptions();
        question.touch();
        List<AnswerOptionRequest> options = request.getOptions();
        for (int index = 0; index < options.size(); index++) {
            AnswerOptionRequest optionRequest = options.get(index);
            AnswerOption option = new AnswerOption();
            option.setText(optionRequest.getText().trim());
            option.setCorrect(optionRequest.isCorrect());
            option.setPosition(index);
            question.addOption(option);
        }
    }

    private void validateQuestion(QuestionRequest request) {
        if (request.getOptions() == null || request.getOptions().size() < 2) {
            throw new BusinessException("A pergunta deve ter pelo menos 2 opções");
        }
        if (request.getOptions().size() > 6) {
            throw new BusinessException("A pergunta deve ter no máximo 6 opções");
        }

        long correctOptions = request.getOptions().stream()
                .filter(AnswerOptionRequest::isCorrect)
                .count();
        if (correctOptions != 1) {
            throw new BusinessException("A pergunta deve ter exatamente uma opção correta");
        }

        if (request.getType() == QuestionType.TRUE_FALSE && request.getOptions().size() != 2) {
            throw new BusinessException("Perguntas do tipo TRUE_FALSE devem ter exatamente 2 opções");
        }

        long distinctOptions = request.getOptions().stream()
                .map(option -> option.getText() == null ? "" : option.getText().trim().toLowerCase(Locale.ROOT))
                .distinct()
                .count();
        if (distinctOptions != request.getOptions().size()) {
            throw new BusinessException("As opções não podem ter textos duplicados");
        }
    }
}
