package com.studyzone.modules.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FloorRepository extends JpaRepository<Floor, UUID> {
    List<Floor> findByTenantIdAndBuildingIdOrderByLevelNumberAsc(UUID tenantId, UUID buildingId);
    Optional<Floor> findByIdAndTenantId(UUID id, UUID tenantId);
}
