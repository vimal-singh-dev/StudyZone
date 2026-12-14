package com.studyzone.modules.audit;

import com.studyzone.common.security.TenantContext;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    List<AuditLog> findTop100ByTenantIdOrderByCreatedAtDesc(UUID tenantId);
}

@RestController
@RequestMapping("/api/v1/audit-logs")
class AuditController {
    private final AuditLogRepository auditLogRepository;

    AuditController(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','PLATFORM_SUPER_ADMIN')")
    public List<AuditLog> list() {
        return auditLogRepository.findTop100ByTenantIdOrderByCreatedAtDesc(TenantContext.tenantId());
    }
}
