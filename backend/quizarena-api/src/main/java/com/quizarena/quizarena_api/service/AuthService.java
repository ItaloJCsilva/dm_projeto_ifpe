package com.quizarena.quizarena_api.service;

import com.quizarena.quizarena_api.dto.request.LoginRequest;
import com.quizarena.quizarena_api.dto.request.RefreshTokenRequest;
import com.quizarena.quizarena_api.dto.request.RegisterRequest;
import com.quizarena.quizarena_api.dto.response.AuthResponse;
import com.quizarena.quizarena_api.dto.response.UserResponse;
import com.quizarena.quizarena_api.entity.User;
import com.quizarena.quizarena_api.exception.BusinessException;
import com.quizarena.quizarena_api.repository.UserRepository;
import com.quizarena.quizarena_api.security.UserDetailsImpl;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessException("Username já está em uso");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("Email já está cadastrado");
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role(User.Role.PLAYER)
                .build();
        user = userRepository.save(user);

        UserDetails userDetails = new UserDetailsImpl(user);
        String accessToken = jwtService.generateAccessToken(userDetails);
        String refreshToken = jwtService.generateRefreshToken(userDetails);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .expiresIn(jwtService.getAccessExpiration())
                .user(mapToUserResponse(user))
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsernameOrEmail(), request.getPassword())
        );

        User user = userRepository.findByUsername(request.getUsernameOrEmail())
                .or(() -> userRepository.findByEmail(request.getUsernameOrEmail()))
                .orElseThrow(() -> new BusinessException("Usuário não encontrado"));

        UserDetails userDetails = new UserDetailsImpl(user);
        String accessToken = jwtService.generateAccessToken(userDetails);
        String refreshToken = jwtService.generateRefreshToken(userDetails);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .expiresIn(jwtService.getAccessExpiration())
                .user(mapToUserResponse(user))
                .build();
    }

    public AuthResponse refreshToken(RefreshTokenRequest request) {
        try {
            if (!jwtService.isTokenOfType(request.getRefreshToken(), JwtService.TokenType.REFRESH)) {
                throw new BusinessException("Refresh token inválido ou expirado");
            }
            String username = jwtService.extractUsername(request.getRefreshToken());

            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new BusinessException("Usuário não encontrado"));

            UserDetails userDetails = new UserDetailsImpl(user);

            if (!jwtService.isTokenValid(request.getRefreshToken(), userDetails)) {
                throw new BusinessException("Refresh token inválido ou expirado");
            }

            String newAccessToken = jwtService.generateAccessToken(userDetails);
            String newRefreshToken = jwtService.generateRefreshToken(userDetails);

            return AuthResponse.builder()
                    .accessToken(newAccessToken)
                    .refreshToken(newRefreshToken)
                    .expiresIn(jwtService.getAccessExpiration())
                    .user(mapToUserResponse(user))
                    .build();
        } catch (JwtException | IllegalArgumentException ex) {
            throw new BusinessException("Refresh token inválido ou expirado");
        }
    }

    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole().name())
                .build();
    }
}
