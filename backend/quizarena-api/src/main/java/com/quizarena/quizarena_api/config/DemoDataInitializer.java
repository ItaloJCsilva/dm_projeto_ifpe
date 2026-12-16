package com.quizarena.quizarena_api.config;

import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cria usuários de demonstração na primeira subida da aplicação para permitir
 * testar uma partida completa (host + jogador) sem cadastro manual.
 * A criação é idempotente: usuários já existentes não são alterados.
 */
@Slf4j
@Component
public class DemoDataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;

    public DemoDataInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${quizarena.seed.enabled:true}") boolean seedEnabled) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            return;
        }
        seedUser("host", "host@quizarena.com", "host123", "Host de Teste");
        seedUser("player", "player@quizarena.com", "player123", "Jogador de Teste");
    }

    private void seedUser(String username, String email, String rawPassword, String fullName) {
        if (userRepository.existsByUsername(username) || userRepository.existsByEmail(email)) {
            log.info("Usuário de teste '{}' já existe; não será recriado", username);
            return;
        }

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(rawPassword))
                .fullName(fullName)
                .role(User.Role.PLAYER)
                .build();
        userRepository.save(user);
        log.info("Usuário de teste criado: {} ({})", username, email);
    }
}
