package com.studyzone.modules.members;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemberRepository extends JpaRepository<Member, UUID> {
    List<Member> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Member> findByTenantIdAndBranchIdOrderByCreatedAtDesc(UUID tenantId, UUID branchId);
    Optional<Member> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<Member> findByTenantIdAndUserId(UUID tenantId, UUID userId);
    boolean existsByTenantIdAndBranchIdAndMobile(UUID tenantId, UUID branchId, String mobile);
    long countByTenantId(UUID tenantId);
}
