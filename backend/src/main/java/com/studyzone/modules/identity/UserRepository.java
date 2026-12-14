package com.studyzone.modules.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByTenantIdAndEmailIgnoreCase(UUID tenantId, String email);
    List<User> findByEmailIgnoreCase(String email);
    List<User> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    Optional<User> findByIdAndTenantId(UUID id, UUID tenantId);
}
