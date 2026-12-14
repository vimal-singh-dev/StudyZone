package com.studyzone.modules.branches;

import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class BranchService {
    private final BranchRepository branchRepository;

    public BranchService(BranchRepository branchRepository) {
        this.branchRepository = branchRepository;
    }

    public List<BranchDto> list() {
        return branchRepository.findByTenantIdOrderByCreatedAtAsc(TenantContext.tenantId())
                .stream().map(BranchDto::from).toList();
    }

    @Transactional
    public BranchDto create(CreateBranchRequest req) {
        UUID tenantId = TenantContext.tenantId();
        if (branchRepository.existsByTenantIdAndCode(tenantId, req.code().trim().toUpperCase())) {
            throw new ConflictException("Branch code already exists: " + req.code());
        }
        Branch b = new Branch();
        b.setTenantId(tenantId);
        b.setName(req.name().trim());
        b.setCode(req.code().trim().toUpperCase());
        b.setAddress(req.address());
        b.setPhone(req.phone());
        b.setEmail(req.email());
        if (req.openingTime() != null) b.setOpeningTime(req.openingTime());
        if (req.closingTime() != null) b.setClosingTime(req.closingTime());
        return BranchDto.from(branchRepository.save(b));
    }

    @Transactional
    public BranchDto update(UUID id, UpdateBranchRequest req) {
        Branch b = branchRepository.findByIdAndTenantId(id, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
        if (req.name() != null && !req.name().isBlank()) b.setName(req.name().trim());
        if (req.address() != null) b.setAddress(req.address());
        if (req.phone() != null) b.setPhone(req.phone());
        if (req.email() != null) b.setEmail(req.email());
        if (req.openingTime() != null) b.setOpeningTime(req.openingTime());
        if (req.closingTime() != null) b.setClosingTime(req.closingTime());
        if (req.status() != null) b.setStatus(req.status());
        return BranchDto.from(branchRepository.save(b));
    }

    public record BranchDto(UUID id, String name, String code, String address, String phone, String email,
                            LocalTime openingTime, LocalTime closingTime, String status) {
        static BranchDto from(Branch b) {
            return new BranchDto(b.getId(), b.getName(), b.getCode(), b.getAddress(), b.getPhone(),
                    b.getEmail(), b.getOpeningTime(), b.getClosingTime(), b.getStatus());
        }
    }

    public record CreateBranchRequest(@NotBlank String name, @NotBlank String code, String address, String phone,
                                      String email, LocalTime openingTime, LocalTime closingTime) {}

    public record UpdateBranchRequest(String name, String address, String phone, String email,
                                      LocalTime openingTime, LocalTime closingTime, String status) {}
}

@RestController
@RequestMapping("/api/v1/branches")
class BranchController {
    private final BranchService branchService;

    BranchController(BranchService branchService) {
        this.branchService = branchService;
    }

    @GetMapping
    public List<BranchService.BranchDto> list() {
        return branchService.list();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','PLATFORM_SUPER_ADMIN')")
    public BranchService.BranchDto create(@Valid @RequestBody BranchService.CreateBranchRequest req) {
        return branchService.create(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','PLATFORM_SUPER_ADMIN')")
    public BranchService.BranchDto update(@PathVariable UUID id, @RequestBody BranchService.UpdateBranchRequest req) {
        return branchService.update(id, req);
    }
}
