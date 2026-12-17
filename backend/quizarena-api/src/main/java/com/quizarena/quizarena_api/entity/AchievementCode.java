package com.quizarena.quizarena_api.entity;

public enum AchievementCode {
    FIRST_MATCH("Primeira partida", "Conclua sua primeira partida."),
    TEN_MATCHES("Veterano", "Conclua 10 partidas."),
    FIFTY_CORRECT("Mente afiada", "Acerte 50 perguntas."),
    FIRST_WIN("Campeão", "Fique em primeiro lugar em uma partida."),
    PERFECT_GAME("Partida perfeita", "Acerte todas as perguntas de uma partida.");

    private final String name;
    private final String description;

    AchievementCode(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }
}
