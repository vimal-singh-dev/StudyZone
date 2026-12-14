package com.studyzone.modules.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoomRepository extends JpaRepository<Room, UUID> {
    List<Room> findByTenantIdAndFloorIdOrderByCreatedAtAsc(UUID tenantId, UUID floorId);
    Optional<Room> findByIdAndTenantId(UUID id, UUID tenantId);
}
