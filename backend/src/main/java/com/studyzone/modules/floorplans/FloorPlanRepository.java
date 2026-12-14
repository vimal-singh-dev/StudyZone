package com.studyzone.modules.floorplans;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FloorPlanRepository extends JpaRepository<FloorPlan, UUID> {
    List<FloorPlan> findByTenantIdAndRoomIdOrderByVersionNumberDesc(UUID tenantId, UUID roomId);
    Optional<FloorPlan> findFirstByTenantIdAndRoomIdAndStatusOrderByVersionNumberDesc(UUID tenantId, UUID roomId, String status);
    Optional<FloorPlan> findByIdAndTenantId(UUID id, UUID tenantId);
}
