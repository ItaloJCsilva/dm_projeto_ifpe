package com.quizarena.quizarena_api.service;

import org.springframework.stereotype.Component;

/**
 * Pontuação estilo Kahoot: acerto vale entre 50% e 100% dos pontos da
 * pergunta, proporcionalmente à velocidade da resposta.
 */
@Component
public class ScoreCalculator {

    public int calculate(int basePoints, long responseTimeMs, long timeLimitMs) {
        if (timeLimitMs <= 0) {
            return basePoints;
        }
        long clamped = Math.max(0, Math.min(responseTimeMs, timeLimitMs));
        double speedFactor = 1.0 - 0.5 * ((double) clamped / (double) timeLimitMs);
        return (int) Math.round(basePoints * speedFactor);
    }
}
