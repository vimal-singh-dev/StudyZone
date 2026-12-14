package com.studyzone.modules.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, UUID> {
    Optional<AttendanceRecord> findByTenantIdAndMemberIdAndCheckOutAtIsNull(UUID tenantId, UUID memberId);
    List<AttendanceRecord> findByTenantIdAndBranchIdAndCheckOutAtIsNull(UUID tenantId, UUID branchId);
    List<AttendanceRecord> findByTenantIdAndBranchIdOrderByCheckInAtDesc(UUID tenantId, UUID branchId);
    List<AttendanceRecord> findByTenantIdAndMemberIdOrderByCheckInAtDesc(UUID tenantId, UUID memberId);
    long countByTenantIdAndBranchIdAndCheckOutAtIsNull(UUID tenantId, UUID branchId);
}
