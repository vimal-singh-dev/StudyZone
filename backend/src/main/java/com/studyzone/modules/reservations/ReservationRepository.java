package com.studyzone.modules.reservations;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, UUID> {
    List<Reservation> findByTenantIdAndBranchIdOrderByCreatedAtDesc(UUID tenantId, UUID branchId);
    Optional<Reservation> findByIdAndTenantId(UUID id, UUID tenantId);
    List<Reservation> findByStatusAndHoldExpiresAtBefore(String status, Instant cutoff);
}
