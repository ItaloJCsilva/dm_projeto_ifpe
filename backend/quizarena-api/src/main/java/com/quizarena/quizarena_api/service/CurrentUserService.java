package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.exception.BusinessException;
import com.quizarena.quizarena_api.exception.ResourceNotFoundException;
import com.quizarena.quizarena_api.repository.UserRepository;
import com.quizarena.quizarena_api.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CurrentUserService {

    private final UserRepository userRepository;

    /**
     * Recupera o usuário autenticado a partir do principal colocado no
     * SecurityContext pelo JwtAuthenticationFilter. Assim evitamos uma query
     * extra em toda requisição autenticada.
     */
    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl userDetails) {
            return userDetails.getUser();
        }

        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new BusinessException("Usuário não autenticado");
        }

        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado"));
    }

    public Long getCurrentUserId() {
        return getCurrentUser().getId();
    }
}
