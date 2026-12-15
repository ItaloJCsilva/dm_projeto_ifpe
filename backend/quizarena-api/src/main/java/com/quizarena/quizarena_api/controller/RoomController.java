package com.quizarena.quizarena_api.controller;

import com.quizarena.quizarena_api.dto.request.CreateRoomRequest;
import com.quizarena.quizarena_api.dto.request.JoinRoomRequest;
import com.quizarena.quizarena_api.dto.response.JoinRoomResponse;
import com.quizarena.quizarena_api.dto.response.RankingResponse;
import com.quizarena.quizarena_api.dto.response.RoomResponse;
import com.quizarena.quizarena_api.service.RoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
@Tag(name = "Partidas", description = "Salas com PIN, lobby, entrada de convidados e ranking")
public class RoomController {

    private final RoomService roomService;

    @PostMapping
    @Operation(summary = "Criar sala",
            description = "Somente o dono do quiz pode abrir uma sala. Gera um PIN único de 6 dígitos.")
    public ResponseEntity<RoomResponse> create(@Valid @RequestBody CreateRoomRequest request) {
        RoomResponse response = roomService.create(request);
        return ResponseEntity.created(URI.create("/api/rooms/" + response.getPin())).body(response);
    }

    @GetMapping("/mine")
    @Operation(summary = "Listar minhas salas",
            description = "Salas criadas pelo host autenticado, da mais recente para a mais antiga.")
    public ResponseEntity<List<RoomResponse>> listMine() {
        return ResponseEntity.ok(roomService.listMine());
    }

    @GetMapping("/{pin}")
    @Operation(summary = "Detalhar sala pelo PIN",
            description = "Retorna status, dados do quiz, jogadores do lobby e contagem.")
    public ResponseEntity<RoomResponse> get(@PathVariable String pin) {
        return ResponseEntity.ok(roomService.getRoom(pin));
    }

    @PostMapping("/{pin}/join")
    @Operation(summary = "Entrar na sala",
            description = "Aberto a convidados. Se enviar um access token válido, vincula o jogador à conta. "
                    + "Retorna o playerToken usado para autenticar o WebSocket.")
    public ResponseEntity<JoinRoomResponse> join(@PathVariable String pin,
                                                 @Valid @RequestBody JoinRoomRequest request) {
        return ResponseEntity.ok(roomService.join(pin, request));
    }

    @GetMapping("/{pin}/ranking")
    @Operation(summary = "Ranking da sala", description = "Ranking atual (parcial durante a partida ou final).")
    public ResponseEntity<RankingResponse> ranking(@PathVariable String pin) {
        return ResponseEntity.ok(roomService.getRanking(pin));
    }
}
