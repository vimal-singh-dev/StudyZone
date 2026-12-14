package com.studyzone.modules.scheduling;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SeatTransferRepository extends JpaRepository<SeatTransfer, UUID> {
    List<SeatTransfer> findByTenantIdAndMemberIdOrderByCreatedAtDesc(UUID tenantId, UUID memberId);
}
