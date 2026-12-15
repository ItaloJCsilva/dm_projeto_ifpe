package com.quizarena.quizarena_api.service;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.function.Function;

@Service
public class JwtService {

    public enum TokenType {
        ACCESS, REFRESH, PLAYER
    }

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.access-expiration}")
    private long accessExpiration;

    @Value("${jwt.refresh-expiration}")
    private long refreshExpiration;

    public long getAccessExpiration() {
        return accessExpiration;
    }

    private SecretKey getSignInKey() {
        // A chave é usada como texto puro (UTF-8), não como Base64.
        // Para HS256 ela precisa ter pelo menos 32 bytes.
        return Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    public Claims parseClaims(String token) {
        return extractAllClaims(token);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSignInKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String generateAccessToken(UserDetails userDetails) {
        return generateToken(userDetails, accessExpiration, TokenType.ACCESS);
    }

    public String generateRefreshToken(UserDetails userDetails) {
        return generateToken(userDetails, refreshExpiration, TokenType.REFRESH);
    }

    private String generateToken(UserDetails userDetails, long expiration, TokenType type) {
        return Jwts.builder()
                .subject(userDetails.getUsername())
                .claim("type", type.name())
                .issuedAt(new Date(System.currentTimeMillis()))
                .expiration(new Date(System.currentTimeMillis() + expiration))
                .signWith(getSignInKey())
                .compact();
    }

    /**
     * Token de jogador/convidado vinculado a uma sala. É aceito apenas no
     * CONNECT do WebSocket (e não como access token da API REST).
     */
    public String generatePlayerToken(Long participantId, String roomPin, String displayName,
                                      boolean guest, String subject, long expirationMs) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(subject)
                .claim("type", TokenType.PLAYER.name())
                .claim("participantId", participantId)
                .claim("roomPin", roomPin)
                .claim("displayName", displayName)
                .claim("guest", guest)
                .issuedAt(new Date(now))
                .expiration(new Date(now + expirationMs))
                .signWith(getSignInKey())
                .compact();
    }

    public String extractTokenType(String token) {
        return extractClaim(token, claims -> claims.get("type", String.class));
    }

    public boolean isTokenOfType(String token, TokenType type) {
        return type.name().equals(extractTokenType(token));
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        final String username = extractUsername(token);
        return username.equals(userDetails.getUsername()) && !isTokenExpired(token);
    }

    private boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }
}
