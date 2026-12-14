package com.studyzone.modules.cards;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MembershipCardRepository extends JpaRepository<MembershipCard, UUID> {
    List<MembershipCard> findByTenantIdAndMemberIdOrderByIssuedAtDesc(UUID tenantId, UUID memberId);
    Optional<MembershipCard> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<MembershipCard> findByQrTokenHash(String qrTokenHash);
    long countByTenantId(UUID tenantId);
}
