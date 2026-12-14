package com.studyzone.modules.scheduling;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ShiftRepository extends JpaRepository<Shift, UUID> {
    List<Shift> findByTenantIdAndBranchIdAndActiveTrueOrderByStartTimeAsc(UUID tenantId, UUID branchId);
    Optional<Shift> findByIdAndTenantId(UUID id, UUID tenantId);
}
