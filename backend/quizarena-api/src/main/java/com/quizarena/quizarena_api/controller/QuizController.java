package com.quizarena.quizarena_api.controller;

import com.quizarena.quizarena_api.dto.request.QuizRequest;
import com.quizarena.quizarena_api.dto.response.PageResponse;
import com.quizarena.quizarena_api.dto.response.QuizDetailResponse;
import com.quizarena.quizarena_api.dto.response.QuizSummaryResponse;
import com.quizarena.quizarena_api.dto.response.TeacherReportResponse;
import com.quizarena.quizarena_api.entity.QuizVisibility;
import com.quizarena.quizarena_api.service.QuizService;
import com.quizarena.quizarena_api.service.TeacherReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/quizzes")
@RequiredArgsConstructor
@Tag(name = "Quizzes", description = "CRUD, busca, paginação e visibilidade de quizzes")
public class QuizController {

    private final QuizService quizService;
    private final TeacherReportService teacherReportService;

    @PostMapping
    @Operation(summary = "Criar quiz",
            description = "O usuário autenticado vira o dono do quiz. A visibilidade padrão é PRIVATE.")
    public ResponseEntity<QuizDetailResponse> create(@Valid @RequestBody QuizRequest request) {
        QuizDetailResponse response = quizService.create(request);
        return ResponseEntity.created(URI.create("/api/quizzes/" + response.getId())).body(response);
    }

    @GetMapping
    @Operation(summary = "Listar quizzes públicos",
            description = "Busca por título ou descrição, com paginação e ordenação.")
    public ResponseEntity<PageResponse<QuizSummaryResponse>> listPublic(
            @Parameter(description = "Termo de busca (título ou descrição)")
            @RequestParam(required = false) String search,
            @Parameter(description = "Página, começando em 0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Tamanho da página (1 a 50)")
            @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Campo de ordenação: createdAt, updatedAt ou title")
            @RequestParam(defaultValue = "createdAt") String sort,
            @Parameter(description = "Direção da ordenação: asc ou desc")
            @RequestParam(defaultValue = "desc") String direction) {
        Pageable pageable = buildPageable(page, size, sort, direction);
        return ResponseEntity.ok(quizService.listPublic(search, pageable));
    }

    @GetMapping("/mine")
    @Operation(summary = "Listar meus quizzes",
            description = "Inclui quizzes públicos e privados do usuário autenticado.")
    public ResponseEntity<PageResponse<QuizSummaryResponse>> listMine(
            @Parameter(description = "Termo de busca (título ou descrição)")
            @RequestParam(required = false) String search,
            @Parameter(description = "Filtro de visibilidade: PUBLIC ou PRIVATE")
            @RequestParam(required = false) QuizVisibility visibility,
            @Parameter(description = "Página, começando em 0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Tamanho da página (1 a 50)")
            @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Campo de ordenação: createdAt, updatedAt ou title")
            @RequestParam(defaultValue = "createdAt") String sort,
            @Parameter(description = "Direção da ordenação: asc ou desc")
            @RequestParam(defaultValue = "desc") String direction) {
        Pageable pageable = buildPageable(page, size, sort, direction);
        return ResponseEntity.ok(quizService.listMine(search, visibility, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhar quiz",
            description = "Retorna perguntas e opções. As respostas corretas só são expostas ao dono do quiz.")
    public ResponseEntity<QuizDetailResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(quizService.getById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar quiz", description = "Somente o dono pode atualizar.")
    public ResponseEntity<QuizDetailResponse> update(@PathVariable Long id,
                                                     @Valid @RequestBody QuizRequest request) {
        return ResponseEntity.ok(quizService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir quiz",
            description = "Somente o dono pode excluir. Perguntas e opções são removidas em cascata.")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        quizService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/report")
    @Operation(summary = "Relatório das partidas concluídas de um quiz",
            description = "Somente o dono do quiz pode consultar o relatório.")
    public ResponseEntity<TeacherReportResponse> getReport(@PathVariable Long id) {
        return ResponseEntity.ok(teacherReportService.getReport(id));
    }

    @GetMapping(value = "/{id}/report.csv", produces = "text/csv")
    @Operation(summary = "Exportar relatório detalhado do quiz em CSV",
            description = "Inclui uma linha por jogador e pergunta, mesmo quando não houve resposta.")
    public ResponseEntity<String> exportReportCsv(@PathVariable Long id) {
        String filename = "quizarena-quiz-" + id + "-report.csv";
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .body(teacherReportService.exportCsv(id));
    }

    private Pageable buildPageable(int page, int size, String sort, String direction) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        String property = switch (sort == null ? "" : sort) {
            case "title", "updatedAt", "createdAt" -> sort;
            default -> "createdAt";
        };

        Sort.Direction sortDirection = "asc".equalsIgnoreCase(direction)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;

        return PageRequest.of(safePage, safeSize, Sort.by(sortDirection, property));
    }
}
