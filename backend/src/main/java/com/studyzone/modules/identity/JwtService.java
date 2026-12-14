package com.studyzone.modules.identity;

import com.studyzone.common.security.TenantPrincipal;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey key;
    private final long accessExpirySeconds;
    private final long refreshExpirySeconds;

    public JwtService(
            @Value("${studyzone.security.jwt-secret}") String secret,
            @Value("${studyzone.security.access-token-expiry-seconds:900}") long accessExpirySeconds,
            @Value("${studyzone.security.refresh-token-expiry-seconds:604800}") long refreshExpirySeconds) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessExpirySeconds = accessExpirySeconds;
        this.refreshExpirySeconds = refreshExpirySeconds;
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        var builder = Jwts.builder()
                .subject(user.getId().toString())
                .claim("tenantId", user.getTenantId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(accessExpirySeconds)));
        if (user.getBranchId() != null) {
            builder.claim("branchId", user.getBranchId().toString());
        }
        return builder.signWith(key).compact();
    }

    public TenantPrincipal parseAccessToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        UUID userId = UUID.fromString(claims.getSubject());
        UUID tenantId = UUID.fromString(claims.get("tenantId", String.class));
        String branchStr = claims.get("branchId", String.class);
        UUID branchId = branchStr != null ? UUID.fromString(branchStr) : null;
        String email = claims.get("email", String.class);
        String role = claims.get("role", String.class);
        return new TenantPrincipal(userId, tenantId, branchId, email, role);
    }

    public long getAccessExpirySeconds() { return accessExpirySeconds; }
    public long getRefreshExpirySeconds() { return refreshExpirySeconds; }
}
