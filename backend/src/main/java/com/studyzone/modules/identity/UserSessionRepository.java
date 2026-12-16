package com.studyzone.modules.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {
    Optional<UserSession> findByRefreshTokenHashAndRevokedFalse(String refreshTokenHash);
    Optional<UserSession> findByIdAndTenantId(UUID id, UUID tenantId);
    List<UserSession> findByTenantIdAndRevokedFalseAndExpiresAtAfterOrderByCreatedAtDesc(UUID tenantId, Instant now);
    List<UserSession> findByTenantIdAndUserIdAndRevokedFalse(UUID tenantId, UUID userId);
    void deleteByUserId(UUID userId);
}
