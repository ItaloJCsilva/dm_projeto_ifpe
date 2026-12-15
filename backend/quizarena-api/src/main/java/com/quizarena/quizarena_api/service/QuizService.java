package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.request.QuizRequest;
import com.quizarena.quizarena_api.dto.response.PageResponse;
import com.quizarena.quizarena_api.dto.response.QuizDetailResponse;
import com.quizarena.quizarena_api.dto.response.QuizSummaryResponse;
import com.quizarena.quizarena_api.entity.Question;
import com.quizarena.quizarena_api.entity.Quiz;
import com.quizarena.quizarena_api.entity.QuizVisibility;
import com.quizarena.quizarena_api.entity.RoomStatus;
import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.exception.BusinessException;
import com.quizarena.quizarena_api.exception.ForbiddenException;
import com.quizarena.quizarena_api.exception.ResourceNotFoundException;
import com.quizarena.quizarena_api.mapper.QuizMapper;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import com.quizarena.quizarena_api.repository.QuestionRepository;
import com.quizarena.quizarena_api.repository.QuizRepository;
import com.quizarena.quizarena_api.repository.projection.QuizSummaryProjection;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final CurrentUserService currentUserService;
    private final QuizMapper quizMapper;
    private final GameRoomRepository gameRoomRepository;

    @Transactional
    public QuizDetailResponse create(QuizRequest request) {
        User owner = currentUserService.getCurrentUser();

        Quiz quiz = new Quiz();
        quiz.setTitle(normalizeTitle(request.getTitle()));
        quiz.setDescription(normalizeDescription(request.getDescription()));
        quiz.setVisibility(request.getVisibility() != null ? request.getVisibility() : QuizVisibility.PRIVATE);
        quiz.setOwner(owner);

        quiz = quizRepository.saveAndFlush(quiz);

        return quizMapper.toDetail(quiz, List.of(), true);
    }

    @Transactional
    public QuizDetailResponse update(Long id, QuizRequest request) {
        Quiz quiz = getOwnedQuiz(id);
        ensureQuizEditable(id);

        quiz.setTitle(normalizeTitle(request.getTitle()));
        quiz.setDescription(normalizeDescription(request.getDescription()));
        if (request.getVisibility() != null) {
            quiz.setVisibility(request.getVisibility());
        }
        quiz.touch();

        quizRepository.flush();

        List<Question> questions = questionRepository.findByQuizIdWithOptions(id);
        return quizMapper.toDetail(quiz, questions, true);
    }

    @Transactional
    public void delete(Long id) {
        Quiz quiz = getOwnedQuiz(id);
        ensureQuizEditable(id);
        quizRepository.delete(quiz);
    }

    public QuizDetailResponse getById(Long id) {
        Quiz quiz = findQuizWithOwner(id);
        boolean owner = isOwner(quiz);

        if (!owner && quiz.getVisibility() != QuizVisibility.PUBLIC) {
            throw new ForbiddenException("Este quiz é privado e pertence a outro usuário");
        }

        List<Question> questions = questionRepository.findByQuizIdWithOptions(id);
        return quizMapper.toDetail(quiz, questions, owner);
    }

    public PageResponse<QuizSummaryResponse> listPublic(String search, Pageable pageable) {
        Page<QuizSummaryProjection> page = quizRepository.searchPublic(
                QuizVisibility.PUBLIC, normalizeSearch(search), pageable);
        return PageResponse.from(page.map(quizMapper::toSummary));
    }

    public PageResponse<QuizSummaryResponse> listMine(String search, QuizVisibility visibility, Pageable pageable) {
        Long ownerId = currentUserService.getCurrentUserId();
        Page<QuizSummaryProjection> page = quizRepository.searchByOwner(
                ownerId, visibility, normalizeSearch(search), pageable);
        return PageResponse.from(page.map(quizMapper::toSummary));
    }

    /**
     * Retorna o quiz garantindo que o usuário autenticado seja o dono.
     * Também é usado pelo QuestionService antes de qualquer alteração.
     */
    public Quiz getOwnedQuiz(Long id) {
        Quiz quiz = findQuizWithOwner(id);
        if (!isOwner(quiz)) {
            throw new ForbiddenException("Apenas o dono do quiz pode realizar esta operação");
        }
        return quiz;
    }

    private Quiz findQuizWithOwner(Long id) {
        return quizRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz não encontrado com id: " + id));
    }

    private boolean isOwner(Quiz quiz) {
        Long currentUserId = currentUserService.getCurrentUserId();
        return quiz.getOwner().getId().equals(currentUserId);
    }

    private void ensureQuizEditable(Long quizId) {
        if (gameRoomRepository.existsByQuizIdAndStatusIn(quizId, RoomStatus.ACTIVE_STATUSES)) {
            throw new BusinessException("Não é possível alterar ou excluir o quiz enquanto houver uma partida em andamento");
        }
    }

    private String normalizeTitle(String title) {
        String normalized = title == null ? "" : title.trim();
        if (normalized.length() < 3) {
            throw new BusinessException("Título deve ter entre 3 e 150 caracteres");
        }
        return normalized;
    }

    private String normalizeDescription(String description) {
        if (description == null) {
            return null;
        }
        String normalized = description.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private String normalizeSearch(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
    }
}
