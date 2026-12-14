package com.studyzone.modules.payments;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    List<Payment> findByTenantIdOrderByPaidAtDesc(UUID tenantId);
    List<Payment> findByTenantIdAndBranchIdOrderByPaidAtDesc(UUID tenantId, UUID branchId);
    List<Payment> findByTenantIdAndMemberIdOrderByPaidAtDesc(UUID tenantId, UUID memberId);
    Optional<Payment> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<Payment> findByTenantIdAndIdempotencyKey(UUID tenantId, String idempotencyKey);
    long countByTenantId(UUID tenantId);
}
