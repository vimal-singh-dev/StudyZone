package com.studyzone.modules.billing;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface FinancialLedgerRepository extends JpaRepository<FinancialLedgerEntry, UUID> {
    List<FinancialLedgerEntry> findByTenantIdAndBranchIdOrderByCreatedAtDesc(UUID tenantId, UUID branchId);
}
