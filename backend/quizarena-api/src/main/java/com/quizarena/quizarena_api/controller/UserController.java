package com.quizarena.quizarena_api.controller;

import com.quizarena.quizarena_api.dto.response.UserResponse;
import com.quizarena.quizarena_api.dto.response.PageResponse;
import com.quizarena.quizarena_api.dto.response.PlayerHistoryResponse;
import com.quizarena.quizarena_api.dto.response.ProfileProgressResponse;
import com.quizarena.quizarena_api.service.UserService;
import com.quizarena.quizarena_api.service.PlayerProgressService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Usuários", description = "Gerenciamento de usuários autenticados")
public class UserController {

    private final UserService userService;
    private final PlayerProgressService playerProgressService;

    @GetMapping("/me")
    @Operation(summary = "Dados do usuário logado")
    @PreAuthorize("hasAnyRole('PLAYER', 'ADMIN')")
    public ResponseEntity<UserResponse> getCurrentUser() {
        return ResponseEntity.ok(userService.getCurrentUser());
    }

    @GetMapping("/me/progress")
    @Operation(summary = "Progresso do jogador", description = "Retorna XP, estatísticas e conquistas do usuário.")
    @PreAuthorize("hasAnyRole('PLAYER', 'ADMIN')")
    public ResponseEntity<ProfileProgressResponse> getCurrentProgress() {
        return ResponseEntity.ok(playerProgressService.getCurrentProgress());
    }

    @GetMapping("/me/history")
    @Operation(summary = "Histórico de partidas concluídas do jogador")
    @PreAuthorize("hasAnyRole('PLAYER', 'ADMIN')")
    public ResponseEntity<PageResponse<PlayerHistoryResponse>> getCurrentHistory(
            @Parameter(description = "Página, começando em 0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Tamanho da página (1 a 50)")
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        return ResponseEntity.ok(playerProgressService.getCurrentHistory(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar usuário por ID")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }
}
