package com.studyzone.modules.billing;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    List<Invoice> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Invoice> findByTenantIdAndBranchIdOrderByCreatedAtDesc(UUID tenantId, UUID branchId);
    List<Invoice> findByTenantIdAndMemberIdOrderByCreatedAtDesc(UUID tenantId, UUID memberId);
    Optional<Invoice> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<Invoice> findByTenantIdAndIdempotencyKey(UUID tenantId, String idempotencyKey);
    long countByTenantId(UUID tenantId);
}
