package com.studyzone.modules.memberships;

import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.members.MemberRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class MembershipService {
    private final MembershipPlanRepository planRepository;
    private final MembershipRepository membershipRepository;
    private final MemberRepository memberRepository;

    public MembershipService(MembershipPlanRepository planRepository, MembershipRepository membershipRepository,
                             MemberRepository memberRepository) {
        this.planRepository = planRepository;
        this.membershipRepository = membershipRepository;
        this.memberRepository = memberRepository;
    }

    public List<MembershipPlan> listPlans(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        return branchId != null
                ? planRepository.findByTenantIdAndBranchIdAndActiveTrueOrderByPriceAsc(tenantId, branchId)
                : planRepository.findByTenantIdOrderByCreatedAtDesc(tenantId);
    }

    @Transactional
    public MembershipPlan createPlan(CreatePlanRequest req) {
        MembershipPlan p = new MembershipPlan();
        p.setTenantId(TenantContext.tenantId());
        p.setBranchId(req.branchId());
        p.setName(req.name().trim());
        if (req.durationUnit() != null) p.setDurationUnit(req.durationUnit());
        if (req.durationValue() != null) p.setDurationValue(req.durationValue());
        if (req.seatMode() != null) p.setSeatMode(req.seatMode());
        if (req.seatTier() != null) p.setSeatTier(req.seatTier());
        p.setPrice(req.price());
        if (req.joiningFee() != null) p.setJoiningFee(req.joiningFee());
        if (req.securityDeposit() != null) p.setSecurityDeposit(req.securityDeposit());
        if (req.graceDays() != null) p.setGraceDays(req.graceDays());
        return planRepository.save(p);
    }

    @Transactional
    public MembershipPlan updatePlan(UUID planId, UpdatePlanRequest req) {
        MembershipPlan p = planRepository.findByIdAndTenantId(planId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Membership plan not found"));
        if (req.name() != null && !req.name().isBlank()) p.setName(req.name().trim());
        if (req.durationUnit() != null) p.setDurationUnit(req.durationUnit());
        if (req.durationValue() != null) p.setDurationValue(req.durationValue());
        if (req.seatMode() != null) p.setSeatMode(req.seatMode());
        if (req.seatTier() != null) p.setSeatTier(req.seatTier());
        if (req.price() != null) p.setPrice(req.price());
        if (req.joiningFee() != null) p.setJoiningFee(req.joiningFee());
        if (req.securityDeposit() != null) p.setSecurityDeposit(req.securityDeposit());
        if (req.graceDays() != null) p.setGraceDays(req.graceDays());
        if (req.active() != null) p.setActive(req.active());
        return planRepository.save(p);
    }

    @Transactional
    public Membership changeMemberPlan(ChangePlanRequest req) {
        UUID tenantId = TenantContext.tenantId();
        var member = memberRepository.findByIdAndTenantId(req.memberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        MembershipPlan newPlan = planRepository.findByIdAndTenantId(req.planId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership plan not found"));

        var existingOpt = membershipRepository.findFirstByTenantIdAndMemberIdAndStatusOrderByEndDateDesc(
                tenantId, member.getId(), "ACTIVE");
        if (existingOpt.isPresent()) {
            Membership existing = existingOpt.get();
            existing.setStatus("UPGRADED");
            membershipRepository.save(existing);
        }

        LocalDate start = LocalDate.now();
        LocalDate end = computeEndDate(start, newPlan.getDurationUnit(), newPlan.getDurationValue());
        Membership next = new Membership();
        next.setTenantId(tenantId);
        next.setBranchId(member.getBranchId());
        next.setMemberId(member.getId());
        next.setPlanId(newPlan.getId());
        next.setShiftId(req.shiftId());
        next.setAgreedPrice(newPlan.getPrice());
        next.setDiscountAmount(BigDecimal.ZERO);
        next.setDepositAmount(newPlan.getSecurityDeposit());
        next.setStartDate(start);
        next.setEndDate(end);
        next.setGraceUntil(end.plusDays(newPlan.getGraceDays()));
        next.setStatus("ACTIVE");
        return membershipRepository.save(next);
    }

    @Transactional
    public Membership subscribe(SubscribeRequest req) {
        UUID tenantId = TenantContext.tenantId();
        var member = memberRepository.findByIdAndTenantId(req.memberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        MembershipPlan plan = planRepository.findByIdAndTenantId(req.planId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership plan not found"));

        LocalDate start = req.startDate() != null ? req.startDate() : LocalDate.now();
        LocalDate end = computeEndDate(start, plan.getDurationUnit(), plan.getDurationValue());

        Membership m = new Membership();
        m.setTenantId(tenantId);
        m.setBranchId(member.getBranchId());
        m.setMemberId(member.getId());
        m.setPlanId(plan.getId());
        m.setShiftId(req.shiftId());
        m.setAgreedPrice(plan.getPrice()); // historical snapshot
        m.setDiscountAmount(req.discountAmount() != null ? req.discountAmount() : BigDecimal.ZERO);
        m.setDepositAmount(plan.getSecurityDeposit());
        m.setStartDate(start);
        m.setEndDate(end);
        m.setGraceUntil(end.plusDays(plan.getGraceDays()));
        m.setStatus("ACTIVE");
        return membershipRepository.save(m);
    }

    @Transactional
    public Membership freeze(UUID membershipId) {
        Membership m = membershipRepository.findByIdAndTenantId(membershipId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Membership not found"));
        if (!"ACTIVE".equals(m.getStatus())) {
            throw new BusinessRuleException("Only active memberships can be frozen");
        }
        m.setStatus("FROZEN");
        return membershipRepository.save(m);
    }

    @Transactional
    public Membership reactivate(UUID membershipId) {
        Membership m = membershipRepository.findByIdAndTenantId(membershipId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Membership not found"));
        if (!"FROZEN".equals(m.getStatus()) && !"SUSPENDED".equals(m.getStatus())) {
            throw new BusinessRuleException("Membership cannot be reactivated from status: " + m.getStatus());
        }
        m.setStatus("ACTIVE");
        return membershipRepository.save(m);
    }

    public List<Membership> listByMember(UUID memberId) {
        return membershipRepository.findByTenantIdAndMemberIdOrderByCreatedAtDesc(TenantContext.tenantId(), memberId);
    }

    private LocalDate computeEndDate(LocalDate start, String unit, int value) {
        return switch (unit.toUpperCase()) {
            case "DAILY", "HOURLY" -> start.plusDays(value);
            case "WEEKLY" -> start.plusWeeks(value);
            case "QUARTERLY" -> start.plusMonths(3L * value);
            case "ANNUAL" -> start.plusYears(value);
            default -> start.plusMonths(value);
        };
    }

    public record CreatePlanRequest(
            @NotNull UUID branchId,
            @NotBlank String name,
            String durationUnit,
            Integer durationValue,
            String seatMode,
            String seatTier,
            @NotNull @DecimalMin("0.00") BigDecimal price,
            BigDecimal joiningFee,
            BigDecimal securityDeposit,
            Integer graceDays
    ) {}

    public record UpdatePlanRequest(
            String name,
            String durationUnit,
            Integer durationValue,
            String seatMode,
            String seatTier,
            @DecimalMin("0.00") BigDecimal price,
            BigDecimal joiningFee,
            BigDecimal securityDeposit,
            Integer graceDays,
            Boolean active
    ) {}

    public record ChangePlanRequest(@NotNull UUID memberId, @NotNull UUID planId, UUID shiftId) {}

    public record SubscribeRequest(
            @NotNull UUID memberId,
            @NotNull UUID planId,
            UUID shiftId,
            LocalDate startDate,
            BigDecimal discountAmount
    ) {}
}

@RestController
@RequestMapping("/api/v1")
class MembershipController {
    private final MembershipService membershipService;

    MembershipController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    @GetMapping("/membership-plans")
    public List<MembershipPlan> listPlans(@RequestParam(required = false) UUID branchId) {
        return membershipService.listPlans(branchId);
    }

    @PostMapping("/membership-plans")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public MembershipPlan createPlan(@Valid @RequestBody MembershipService.CreatePlanRequest req) {
        return membershipService.createPlan(req);
    }

    @PutMapping("/membership-plans/{id}")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public MembershipPlan updatePlan(@PathVariable UUID id, @Valid @RequestBody MembershipService.UpdatePlanRequest req) {
        return membershipService.updatePlan(id, req);
    }

    @PostMapping("/memberships/change-plan")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Membership changePlan(@Valid @RequestBody MembershipService.ChangePlanRequest req) {
        return membershipService.changeMemberPlan(req);
    }

    @GetMapping("/memberships")
    public List<Membership> listByMember(@RequestParam UUID memberId) {
        return membershipService.listByMember(memberId);
    }

    @PostMapping("/memberships")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Membership subscribe(@Valid @RequestBody MembershipService.SubscribeRequest req) {
        return membershipService.subscribe(req);
    }

    @PostMapping("/memberships/{id}/freeze")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Membership freeze(@PathVariable UUID id) {
        return membershipService.freeze(id);
    }

    @PostMapping("/memberships/{id}/reactivate")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Membership reactivate(@PathVariable UUID id) {
        return membershipService.reactivate(id);
    }
}
