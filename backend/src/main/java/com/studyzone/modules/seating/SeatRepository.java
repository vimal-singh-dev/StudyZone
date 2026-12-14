package com.studyzone.modules.seating;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SeatRepository extends JpaRepository<Seat, UUID> {
    List<Seat> findByTenantIdAndRoomIdOrderBySeatCodeAsc(UUID tenantId, UUID roomId);
    List<Seat> findByTenantIdAndBranchIdOrderBySeatCodeAsc(UUID tenantId, UUID branchId);
    Optional<Seat> findByIdAndTenantId(UUID id, UUID tenantId);
    long countByTenantIdAndBranchId(UUID tenantId, UUID branchId);
}
