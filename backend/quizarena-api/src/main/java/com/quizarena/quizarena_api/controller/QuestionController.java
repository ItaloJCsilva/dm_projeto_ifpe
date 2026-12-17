package com.quizarena.quizarena_api.controller;

import com.quizarena.quizarena_api.dto.request.QuestionRequest;
import com.quizarena.quizarena_api.dto.request.ReorderQuestionsRequest;
import com.quizarena.quizarena_api.dto.response.QuestionResponse;
import com.quizarena.quizarena_api.service.QuestionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/quizzes/{quizId}/questions")
@RequiredArgsConstructor
@Tag(name = "Perguntas", description = "CRUD de perguntas e alternativas de um quiz")
public class QuestionController {

    private final QuestionService questionService;

    @PostMapping
    @Operation(summary = "Adicionar pergunta",
            description = "Somente o dono do quiz. A pergunta é adicionada ao final da lista.")
    public ResponseEntity<QuestionResponse> create(@PathVariable Long quizId,
                                                   @Valid @RequestBody QuestionRequest request) {
        QuestionResponse response = questionService.create(quizId, request);
        return ResponseEntity.created(URI.create("/api/quizzes/" + quizId + "/questions/" + response.getId()))
                .body(response);
    }

    @GetMapping
    @Operation(summary = "Listar perguntas do quiz", description = "Somente o dono do quiz.")
    public ResponseEntity<List<QuestionResponse>> list(@PathVariable Long quizId) {
        return ResponseEntity.ok(questionService.list(quizId));
    }

    @GetMapping("/{questionId}")
    @Operation(summary = "Detalhar pergunta", description = "Somente o dono do quiz.")
    public ResponseEntity<QuestionResponse> get(@PathVariable Long quizId,
                                                @PathVariable Long questionId) {
        return ResponseEntity.ok(questionService.get(quizId, questionId));
    }

    @PutMapping("/{questionId}")
    @Operation(summary = "Atualizar pergunta",
            description = "Somente o dono do quiz. As alternativas são substituídas pelas enviadas.")
    public ResponseEntity<QuestionResponse> update(@PathVariable Long quizId,
                                                   @PathVariable Long questionId,
                                                   @Valid @RequestBody QuestionRequest request) {
        return ResponseEntity.ok(questionService.update(quizId, questionId, request));
    }

    @DeleteMapping("/{questionId}")
    @Operation(summary = "Excluir pergunta",
            description = "Somente o dono do quiz. As posições restantes são reindexadas.")
    public ResponseEntity<Void> delete(@PathVariable Long quizId,
                                       @PathVariable Long questionId) {
        questionService.delete(quizId, questionId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/reorder")
    @Operation(summary = "Reordenar perguntas",
            description = "Envie todos os IDs na ordem desejada. Somente o dono do quiz.")
    public ResponseEntity<List<QuestionResponse>> reorder(@PathVariable Long quizId,
                                                          @Valid @RequestBody ReorderQuestionsRequest request) {
        return ResponseEntity.ok(questionService.reorder(quizId, request));
    }
}
