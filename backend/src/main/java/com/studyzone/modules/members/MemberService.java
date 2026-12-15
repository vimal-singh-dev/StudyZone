package com.studyzone.modules.members;

import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class MemberService {
    private final MemberRepository memberRepository;

    public MemberService(MemberRepository memberRepository) {
        this.memberRepository = memberRepository;
    }

    public List<Member> list(UUID branchId, String query) {
        UUID tenantId = TenantContext.tenantId();
        List<Member> all = branchId != null
                ? memberRepository.findByTenantIdAndBranchIdOrderByCreatedAtDesc(tenantId, branchId)
                : memberRepository.findByTenantIdOrderByCreatedAtDesc(tenantId);
        if (query == null || query.isBlank()) return all;
        String q = query.trim().toLowerCase();
        return all.stream().filter(m ->
                m.getFullName().toLowerCase().contains(q)
                        || m.getMobile().toLowerCase().contains(q)
                        || m.getMemberCode().toLowerCase().contains(q)
        ).toList();
    }

    public Member get(UUID id) {
        return memberRepository.findByIdAndTenantId(id, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
    }

    @Transactional
    public Member register(CreateMemberRequest req) {
        UUID tenantId = TenantContext.tenantId();
        String mobile = req.mobile().trim();
        if (memberRepository.existsByTenantIdAndBranchIdAndMobile(tenantId, req.branchId(), mobile)) {
            throw new ConflictException("A member with mobile " + mobile + " already exists in this branch");
        }
        long count = memberRepository.countByTenantId(tenantId) + 1;
        String code = String.format("SZ-%04d", count);

        Member m = new Member();
        m.setTenantId(tenantId);
        m.setBranchId(req.branchId());
        m.setMemberCode(code);
        m.setFullName(req.fullName().trim());
        m.setMobile(mobile);
        m.setEmail(req.email());
        m.setInstitution(req.institution());
        m.setCourse(req.course());
        m.setExamCategory(req.examCategory());
        m.setEmergencyContact(req.emergencyContact());
        m.setAddress(req.address());
        m.setLockerNumber(req.lockerNumber());
        m.setNotes(req.notes());
        if (req.joiningDate() != null) m.setJoiningDate(req.joiningDate());
        return memberRepository.save(m);
    }

    @Transactional
    public Member updateStatus(UUID id, String status) {
        Member m = get(id);
        m.setStatus(status);
        return memberRepository.save(m);
    }

    public record CreateMemberRequest(
            @NotNull UUID branchId,
            @NotBlank String fullName,
            @NotBlank @Pattern(regexp = "^(\\+91[\\-\\s]?)?[6-9]\\d{9}$|^\\+[1-9]\\d{7,14}$", message = "Enter a valid 10-digit mobile number or +E.164 number") String mobile,
            @Pattern(regexp = "^$|^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", message = "Enter a valid email address") String email,
            String institution,
            String course,
            String examCategory,
            String emergencyContact,
            String address,
            String lockerNumber,
            String notes,
            LocalDate joiningDate
    ) {}
}

@RestController
@RequestMapping("/api/v1/members")
class MemberController {
    private final MemberService memberService;

    MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public List<Member> list(@RequestParam(required = false) UUID branchId,
                             @RequestParam(required = false) String q) {
        return memberService.list(branchId, q);
    }

    @GetMapping("/{id}")
    public Member get(@PathVariable UUID id) {
        return memberService.get(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Member register(@Valid @RequestBody MemberService.CreateMemberRequest req) {
        return memberService.register(req);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Member updateStatus(@PathVariable UUID id, @RequestBody StatusReq req) {
        return memberService.updateStatus(id, req.status());
    }

    record StatusReq(String status) {}
}
