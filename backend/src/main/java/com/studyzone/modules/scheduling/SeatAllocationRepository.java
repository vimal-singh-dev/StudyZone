package com.studyzone.modules.scheduling;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SeatAllocationRepository extends JpaRepository<SeatAllocation, UUID> {
    List<SeatAllocation> findByTenantIdAndBranchIdAndStatus(UUID tenantId, UUID branchId, String status);
    List<SeatAllocation> findByTenantIdAndSeatIdAndStatus(UUID tenantId, UUID seatId, String status);
    Optional<SeatAllocation> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<SeatAllocation> findFirstByTenantIdAndMemberIdAndStatus(UUID tenantId, UUID memberId, String status);

    @Query("""
            SELECT a FROM SeatAllocation a
            WHERE a.tenantId = :tenantId
              AND a.seatId = :seatId
              AND a.status = 'ACTIVE'
              AND a.startAt < :endAt
              AND a.endAt > :startAt
            """)
    List<SeatAllocation> findOverlappingActive(UUID tenantId, UUID seatId, Instant startAt, Instant endAt);
}
