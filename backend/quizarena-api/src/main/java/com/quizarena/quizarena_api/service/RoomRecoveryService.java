package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.entity.GameRoom;
import com.quizarena.quizarena_api.entity.RoomStatus;
import com.quizarena.quizarena_api.repository.GameRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Como os cronômetros ficam em memória, salas em andamento de uma execução
 * anterior são canceladas ao subir a aplicação para evitar estados órfãos.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RoomRecoveryService implements ApplicationRunner {

    private final GameRoomRepository roomRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<GameRoom> unfinished = roomRepository.findAllByStatusIn(RoomStatus.ACTIVE_STATUSES);
        if (unfinished.isEmpty()) {
            return;
        }
        Instant now = Instant.now();
        for (GameRoom room : unfinished) {
            room.setStatus(RoomStatus.CANCELLED);
            room.setFinishedAt(now);
            room.setQuestionEndsAt(null);
            room.setRevealEndsAt(null);
        }
        roomRepository.saveAll(unfinished);
        log.info("{} sala(s) em andamento de execuções anteriores foram canceladas", unfinished.size());
    }
}
