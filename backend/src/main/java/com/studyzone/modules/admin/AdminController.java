package com.studyzone.modules.admin;

import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.modules.tenancy.Tenant;
import com.studyzone.modules.tenancy.TenantRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/tenants")
@PreAuthorize("hasRole('PLATFORM_SUPER_ADMIN')")
public class AdminController {
    private final TenantRepository tenantRepository;

    public AdminController(TenantRepository tenantRepository) {
        this.tenantRepository = tenantRepository;
    }

    @GetMapping
    public List<Tenant> listTenants() {
        return tenantRepository.findAll();
    }

    @PatchMapping("/{id}/status")
    public Tenant updateStatus(@PathVariable UUID id, @RequestBody StatusReq req) {
        Tenant t = tenantRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Tenant not found"));
        t.setStatus(req.status());
        return tenantRepository.save(t);
    }

    record StatusReq(String status) {}
}
