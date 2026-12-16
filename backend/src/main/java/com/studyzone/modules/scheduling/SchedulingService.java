package com.studyzone.modules.scheduling;

import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.members.Member;
import com.studyzone.modules.members.MemberRepository;
import com.studyzone.modules.memberships.Membership;
import com.studyzone.modules.memberships.MembershipPlan;
import com.studyzone.modules.memberships.MembershipPlanRepository;
import com.studyzone.modules.memberships.MembershipRepository;
import com.studyzone.modules.seating.Seat;
import com.studyzone.modules.seating.SeatRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;
import java.util.*;

@Service
public class SchedulingService {
    private final ShiftRepository shiftRepository;
    private final SeatAllocationRepository allocationRepository;
    private final SeatTransferRepository transferRepository;
    private final SeatRepository seatRepository;
    private final MemberRepository memberRepository;
    private final MembershipRepository membershipRepository;
    private final MembershipPlanRepository planRepository;

    public SchedulingService(ShiftRepository shiftRepository, SeatAllocationRepository allocationRepository,
                             SeatTransferRepository transferRepository, SeatRepository seatRepository,
                             MemberRepository memberRepository, MembershipRepository membershipRepository,
                             MembershipPlanRepository planRepository) {
        this.shiftRepository = shiftRepository;
        this.allocationRepository = allocationRepository;
        this.transferRepository = transferRepository;
        this.seatRepository = seatRepository;
        this.memberRepository = memberRepository;
        this.membershipRepository = membershipRepository;
        this.planRepository = planRepository;
    }

    public List<Shift> listShifts(UUID branchId) {
        return shiftRepository.findByTenantIdAndBranchIdAndActiveTrueOrderByStartTimeAsc(TenantContext.tenantId(), branchId);
    }

    @Transactional
    public Shift createShift(CreateShiftRequest req) {
        Shift s = new Shift();
        s.setTenantId(TenantContext.tenantId());
        s.setBranchId(req.branchId());
        s.setName(req.name().trim());
        s.setStartTime(req.startTime());
        s.setEndTime(req.endTime());
        s.setCrossesMidnight(req.endTime().isBefore(req.startTime()));
        return shiftRepository.save(s);
    }

    @Transactional
    public SeatAllocation allocate(AllocateSeatRequest req) {
        UUID tenantId = TenantContext.tenantId();
        if (!req.endAt().isAfter(req.startAt())) {
            throw new BusinessRuleException("Allocation end time must be after start time");
        }
        Seat seat = seatRepository.findByIdAndTenantId(req.seatId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Seat not found"));
        if (!"AVAILABLE".equals(seat.getPhysicalStatus())) {
            throw new BusinessRuleException("Seat is currently marked as " + seat.getPhysicalStatus());
        }
        Member member = memberRepository.findByIdAndTenantId(req.memberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        var overlaps = allocationRepository.findOverlappingActive(tenantId, seat.getId(), req.startAt(), req.endAt());
        if (!overlaps.isEmpty()) {
            // Allow shift sharing only when both allocations specify non-overlapping shifts
            if (req.shiftId() == null) {
                throw new ConflictException("Seat is already allocated for an overlapping period");
            }
            Shift requestedShift = shiftRepository.findByIdAndTenantId(req.shiftId(), tenantId)
                    .orElseThrow(() -> new ResourceNotFoundException("Shift not found"));
            for (SeatAllocation existing : overlaps) {
                if (existing.getShiftId() == null) {
                    throw new ConflictException("Seat has a full-day overlapping allocation");
                }
                Shift existingShift = shiftRepository.findByIdAndTenantId(existing.getShiftId(), tenantId).orElse(null);
                if (existingShift == null || shiftsOverlap(requestedShift, existingShift)) {
                    throw new ConflictException("Seat is already allocated for an overlapping shift");
                }
            }
        }

        SeatAllocation alloc = new SeatAllocation();
        alloc.setTenantId(tenantId);
        alloc.setBranchId(seat.getBranchId());
        alloc.setSeatId(seat.getId());
        alloc.setMemberId(member.getId());
        alloc.setMembershipId(req.membershipId());
        alloc.setShiftId(req.shiftId());
        alloc.setStartAt(req.startAt());
        alloc.setEndAt(req.endAt());
        alloc.setStatus("ACTIVE");
        return allocationRepository.save(alloc);
    }

    @Transactional
    public SeatAllocation transfer(TransferSeatRequest req) {
        UUID tenantId = TenantContext.tenantId();
        SeatAllocation current = allocationRepository.findByIdAndTenantId(req.allocationId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Allocation not found"));
        if (!"ACTIVE".equals(current.getStatus())) {
            throw new BusinessRuleException("Only active allocations can be transferred");
        }
        Seat targetSeat = seatRepository.findByIdAndTenantId(req.targetSeatId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Target seat not found"));
        if (!"AVAILABLE".equals(targetSeat.getPhysicalStatus())) {
            throw new BusinessRuleException("Target seat is not available: " + targetSeat.getPhysicalStatus());
        }
        if (!targetSeat.getBranchId().equals(current.getBranchId())) {
            throw new BusinessRuleException("Cannot transfer across branches");
        }

        UUID oldSeatId = current.getSeatId();
        current.setStatus("TRANSFERRED");
        allocationRepository.save(current);

        SeatAllocation next = allocate(new AllocateSeatRequest(
                targetSeat.getId(), current.getMemberId(), current.getMembershipId(),
                current.getShiftId(), Instant.now().isAfter(current.getStartAt()) ? Instant.now() : current.getStartAt(),
                current.getEndAt()
        ));

        SeatTransfer log = new SeatTransfer();
        log.setTenantId(tenantId);
        log.setBranchId(current.getBranchId());
        log.setMemberId(current.getMemberId());
        log.setFromSeatId(oldSeatId);
        log.setToSeatId(targetSeat.getId());
        log.setReason(req.reason());
        log.setProratedAdjustment(req.proratedAdjustment() != null ? req.proratedAdjustment() : BigDecimal.ZERO);
        log.setPerformedBy(TenantContext.userId());
        transferRepository.save(log);

        return next;
    }

    @Transactional
    public List<SeatAllocation> swap(SwapSeatsRequest req) {
        UUID tenantId = TenantContext.tenantId();
        SeatAllocation a = allocationRepository.findByIdAndTenantId(req.allocationAId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("First allocation not found"));
        SeatAllocation b = allocationRepository.findByIdAndTenantId(req.allocationBId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Second allocation not found"));
        if (!"ACTIVE".equals(a.getStatus()) || !"ACTIVE".equals(b.getStatus())) {
            throw new BusinessRuleException("Both allocations must be active to swap");
        }
        if (!a.getBranchId().equals(b.getBranchId())) {
            throw new BusinessRuleException("Cannot swap seats across branches");
        }

        UUID seatA = a.getSeatId();
        UUID seatB = b.getSeatId();
        // Temporarily mark allocation A as SWAPPING and flush so PostgreSQL's
        // EXCLUDE USING gist (... WHERE status = 'ACTIVE') does not reject overlapping
        // seat swaps mid-transaction.
        a.setStatus("SWAPPING");
        allocationRepository.saveAndFlush(a);
        b.setSeatId(seatA);
        allocationRepository.saveAndFlush(b);
        a.setSeatId(seatB);
        a.setStatus("ACTIVE");
        allocationRepository.saveAndFlush(a);

        SeatTransfer logA = new SeatTransfer();
        logA.setTenantId(tenantId);
        logA.setBranchId(a.getBranchId());
        logA.setMemberId(a.getMemberId());
        logA.setFromSeatId(seatA);
        logA.setToSeatId(seatB);
        logA.setReason("Atomic swap: " + (req.reason() != null ? req.reason() : ""));
        logA.setPerformedBy(TenantContext.userId());
        transferRepository.save(logA);

        SeatTransfer logB = new SeatTransfer();
        logB.setTenantId(tenantId);
        logB.setBranchId(b.getBranchId());
        logB.setMemberId(b.getMemberId());
        logB.setFromSeatId(seatB);
        logB.setToSeatId(seatA);
        logB.setReason("Atomic swap: " + (req.reason() != null ? req.reason() : ""));
        logB.setPerformedBy(TenantContext.userId());
        transferRepository.save(logB);

        return List.of(a, b);
    }

    @Transactional
    public SeatAllocation release(UUID allocationId) {
        SeatAllocation a = allocationRepository.findByIdAndTenantId(allocationId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Allocation not found"));
        a.setStatus("RELEASED");
        return allocationRepository.save(a);
    }

    public List<LiveSeatView> liveFloor(UUID branchId, UUID roomId) {
        UUID tenantId = TenantContext.tenantId();
        List<Seat> seats = roomId != null
                ? seatRepository.findByTenantIdAndRoomIdOrderBySeatCodeAsc(tenantId, roomId)
                : seatRepository.findByTenantIdAndBranchIdOrderBySeatCodeAsc(tenantId, branchId);
        List<SeatAllocation> active = allocationRepository.findByTenantIdAndBranchIdAndStatus(tenantId, branchId, "ACTIVE");
        Map<UUID, List<SeatAllocation>> bySeat = new HashMap<>();
        for (SeatAllocation sa : active) {
            bySeat.computeIfAbsent(sa.getSeatId(), k -> new ArrayList<>()).add(sa);
        }
        Map<UUID, Member> memberCache = new HashMap<>();
        Map<UUID, MembershipPlan> planCache = new HashMap<>();
        return seats.stream().map(s -> {
            List<SeatAllocation> seatAllocs = bySeat.getOrDefault(s.getId(), List.of());
            String computedStatus = !"AVAILABLE".equals(s.getPhysicalStatus())
                    ? s.getPhysicalStatus()
                    : (seatAllocs.isEmpty() ? "AVAILABLE" : "ASSIGNED");
            List<LiveAllocationInfo> allocInfos = seatAllocs.stream().map(sa -> {
                Member m = memberCache.computeIfAbsent(sa.getMemberId(),
                        id -> memberRepository.findByIdAndTenantId(id, tenantId).orElse(null));
                Membership activeMs = membershipRepository
                        .findFirstByTenantIdAndMemberIdAndStatusOrderByEndDateDesc(tenantId, sa.getMemberId(), "ACTIVE")
                        .orElse(null);
                MembershipPlan plan = activeMs != null
                        ? planCache.computeIfAbsent(activeMs.getPlanId(),
                            id -> planRepository.findByIdAndTenantId(id, tenantId).orElse(null))
                        : null;
                return new LiveAllocationInfo(sa.getId(), sa.getMemberId(),
                        m != null ? m.getFullName() : "Member", m != null ? m.getMemberCode() : "",
                        sa.getShiftId(), plan != null ? plan.getId() : null,
                        plan != null ? plan.getName() : null, sa.getStartAt(), sa.getEndAt());
            }).toList();
            return new LiveSeatView(s.getId(), s.getRoomId(), s.getSeatCode(), s.getSeatType(),
                    s.getPhysicalStatus(), computedStatus, s.getXPos(), s.getYPos(),
                    s.getWidth(), s.getHeight(), s.getRotation(), s.isHasPower(), s.isHasAc(), allocInfos);
        }).toList();
    }

    private boolean shiftsOverlap(Shift a, Shift b) {
        int aStart = a.getStartTime().toSecondOfDay();
        int aEnd = a.getEndTime().toSecondOfDay();
        if (a.isCrossesMidnight() || aEnd <= aStart) aEnd += 86400;
        int bStart = b.getStartTime().toSecondOfDay();
        int bEnd = b.getEndTime().toSecondOfDay();
        if (b.isCrossesMidnight() || bEnd <= bStart) bEnd += 86400;
        if (aStart < bEnd && bStart < aEnd) return true;
        if (aEnd > 86400 && bStart < (aEnd - 86400)) return true;
        return bEnd > 86400 && aStart < (bEnd - 86400);
    }

    public record CreateShiftRequest(@NotNull UUID branchId, @NotBlank String name,
                                     @NotNull LocalTime startTime, @NotNull LocalTime endTime) {}

    public record AllocateSeatRequest(@NotNull UUID seatId, @NotNull UUID memberId, UUID membershipId,
                                      UUID shiftId, @NotNull Instant startAt, @NotNull Instant endAt) {}

    public record TransferSeatRequest(@NotNull UUID allocationId, @NotNull UUID targetSeatId,
                                      String reason, BigDecimal proratedAdjustment) {}

    public record SwapSeatsRequest(@NotNull UUID allocationAId, @NotNull UUID allocationBId, String reason) {}

    public record LiveAllocationInfo(UUID allocationId, UUID memberId, String memberName, String memberCode,
                                     UUID shiftId, UUID planId, String planName, Instant startAt, Instant endAt) {}

    public record LiveSeatView(UUID seatId, UUID roomId, String seatCode, String seatType,
                               String physicalStatus, String status, double xPos, double yPos,
                               double width, double height, double rotation, boolean hasPower, boolean hasAc,
                               List<LiveAllocationInfo> allocations) {}
}

@RestController
@RequestMapping("/api/v1")
class SchedulingController {
    private final SchedulingService schedulingService;

    SchedulingController(SchedulingService schedulingService) {
        this.schedulingService = schedulingService;
    }

    @GetMapping("/shifts")
    public List<Shift> listShifts(@RequestParam UUID branchId) {
        return schedulingService.listShifts(branchId);
    }

    @PostMapping("/shifts")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Shift createShift(@Valid @RequestBody SchedulingService.CreateShiftRequest req) {
        return schedulingService.createShift(req);
    }

    @GetMapping("/live-floor")
    public List<SchedulingService.LiveSeatView> liveFloor(@RequestParam UUID branchId,
                                                          @RequestParam(required = false) UUID roomId) {
        return schedulingService.liveFloor(branchId, roomId);
    }

    @PostMapping("/allocations")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public SeatAllocation allocate(@Valid @RequestBody SchedulingService.AllocateSeatRequest req) {
        return schedulingService.allocate(req);
    }

    @PostMapping("/allocations/transfer")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public SeatAllocation transfer(@Valid @RequestBody SchedulingService.TransferSeatRequest req) {
        return schedulingService.transfer(req);
    }

    @PostMapping("/allocations/swap")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public List<SeatAllocation> swap(@Valid @RequestBody SchedulingService.SwapSeatsRequest req) {
        return schedulingService.swap(req);
    }

    @PostMapping("/allocations/{id}/release")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public SeatAllocation release(@PathVariable UUID id) {
        return schedulingService.release(id);
    }
}
