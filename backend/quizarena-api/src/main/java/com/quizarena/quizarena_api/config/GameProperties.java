package com.quizarena.quizarena_api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "quizarena.game")
@Getter
@Setter
public class GameProperties {

    /** Tempo de exibição do resultado de uma pergunta antes de avançar. */
    private long revealDurationMs = 7000;

    /** Se true, o servidor avança para a próxima pergunta ao fim do reveal. */
    private boolean autoAdvance = true;

    /** Validade do token de jogador/convidado emitido no join. */
    private long playerTokenExpirationMs = 43_200_000L;
}
