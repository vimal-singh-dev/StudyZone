package com.studyzone.modules.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BuildingRepository extends JpaRepository<Building, UUID> {
    List<Building> findByTenantIdAndBranchIdOrderByCreatedAtAsc(UUID tenantId, UUID branchId);
    Optional<Building> findByIdAndTenantId(UUID id, UUID tenantId);
}
