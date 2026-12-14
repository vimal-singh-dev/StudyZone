package com.studyzone.modules.memberships;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MembershipRepository extends JpaRepository<Membership, UUID> {
    List<Membership> findByTenantIdAndMemberIdOrderByCreatedAtDesc(UUID tenantId, UUID memberId);
    Optional<Membership> findFirstByTenantIdAndMemberIdAndStatusOrderByEndDateDesc(UUID tenantId, UUID memberId, String status);
    Optional<Membership> findByIdAndTenantId(UUID id, UUID tenantId);
    List<Membership> findByTenantIdAndStatus(UUID tenantId, String status);
}
