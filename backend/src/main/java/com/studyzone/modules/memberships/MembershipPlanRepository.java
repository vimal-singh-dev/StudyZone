package com.studyzone.modules.memberships;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MembershipPlanRepository extends JpaRepository<MembershipPlan, UUID> {
    List<MembershipPlan> findByTenantIdAndBranchIdAndActiveTrueOrderByPriceAsc(UUID tenantId, UUID branchId);
    List<MembershipPlan> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    Optional<MembershipPlan> findByIdAndTenantId(UUID id, UUID tenantId);
}
