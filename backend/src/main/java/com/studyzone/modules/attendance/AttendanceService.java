package com.studyzone.modules.attendance;

import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.cards.CardService;
import com.studyzone.modules.cards.MembershipCard;
import com.studyzone.modules.cards.MembershipCardRepository;
import com.studyzone.modules.members.Member;
import com.studyzone.modules.members.MemberRepository;
import com.studyzone.modules.scheduling.SeatAllocation;
import com.studyzone.modules.scheduling.SeatAllocationRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class AttendanceService {
    private final AttendanceRepository attendanceRepository;
    private final MembershipCardRepository cardRepository;
    private final MemberRepository memberRepository;
    private final SeatAllocationRepository allocationRepository;

    public AttendanceService(AttendanceRepository attendanceRepository, MembershipCardRepository cardRepository,
                             MemberRepository memberRepository, SeatAllocationRepository allocationRepository) {
        this.attendanceRepository = attendanceRepository;
        this.cardRepository = cardRepository;
        this.memberRepository = memberRepository;
        this.allocationRepository = allocationRepository;
    }

    @Transactional
    public AttendanceRecord checkInManual(UUID memberId, String notes) {
        UUID tenantId = TenantContext.tenantId();
        Member member = memberRepository.findByIdAndTenantId(memberId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        if (!"ACTIVE".equals(member.getStatus())) {
            throw new BusinessRuleException("Member account is " + member.getStatus());
        }
        if (attendanceRepository.findByTenantIdAndMemberIdAndCheckOutAtIsNull(tenantId, memberId).isPresent()) {
            throw new ConflictException("Member is already checked in");
        }
        UUID seatId = allocationRepository.findFirstByTenantIdAndMemberIdAndStatus(tenantId, memberId, "ACTIVE")
                .map(SeatAllocation::getSeatId).orElse(null);

        AttendanceRecord r = new AttendanceRecord();
        r.setTenantId(tenantId);
        r.setBranchId(member.getBranchId());
        r.setMemberId(memberId);
        r.setSeatId(seatId);
        r.setMethod("MANUAL");
        r.setNotes(notes);
        return attendanceRepository.save(r);
    }

    @Transactional
    public AttendanceRecord checkOutManual(UUID memberId) {
        UUID tenantId = TenantContext.tenantId();
        AttendanceRecord active = attendanceRepository.findByTenantIdAndMemberIdAndCheckOutAtIsNull(tenantId, memberId)
                .orElseThrow(() -> new BusinessRuleException("No active check-in session found for member"));
        Instant now = Instant.now();
        active.setCheckOutAt(now);
        active.setDurationMinutes((int) Math.max(1, Duration.between(active.getCheckInAt(), now).toMinutes()));
        return attendanceRepository.save(active);
    }

    @Transactional
    public AttendanceRecord scanQr(String rawToken) {
        UUID tenantId = TenantContext.tenantId();
        MembershipCard card = cardRepository.findByQrTokenHash(CardService.sha256(rawToken))
                .filter(c -> c.getTenantId().equals(tenantId))
                .orElseThrow(() -> new ResourceNotFoundException("Invalid QR membership card"));

        if (!"ACTIVE".equals(card.getStatus())) {
            throw new BusinessRuleException("Membership card is " + card.getStatus());
        }
        if (card.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessRuleException("Membership card has expired");
        }

        var active = attendanceRepository.findByTenantIdAndMemberIdAndCheckOutAtIsNull(tenantId, card.getMemberId());
        if (active.isPresent()) {
            return checkOutManual(card.getMemberId());
        }
        AttendanceRecord rec = checkInManual(card.getMemberId(), "QR Scan");
        rec.setMethod("QR");
        return attendanceRepository.save(rec);
    }

    public List<AttendanceRecord> listBranchAttendance(UUID branchId, boolean activeOnly) {
        UUID tenantId = TenantContext.tenantId();
        return activeOnly
                ? attendanceRepository.findByTenantIdAndBranchIdAndCheckOutAtIsNull(tenantId, branchId)
                : attendanceRepository.findByTenantIdAndBranchIdOrderByCheckInAtDesc(tenantId, branchId);
    }
}

@RestController
@RequestMapping("/api/v1/attendance")
class AttendanceController {
    private final AttendanceService attendanceService;

    AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping
    public List<AttendanceRecord> list(@RequestParam UUID branchId,
                                       @RequestParam(defaultValue = "false") boolean activeOnly) {
        return attendanceService.listBranchAttendance(branchId, activeOnly);
    }

    @PostMapping("/check-in")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public AttendanceRecord checkIn(@RequestBody CheckReq req) {
        return attendanceService.checkInManual(req.memberId(), req.notes());
    }

    @PostMapping("/check-out")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public AttendanceRecord checkOut(@RequestBody CheckReq req) {
        return attendanceService.checkOutManual(req.memberId());
    }

    @PostMapping("/scan-qr")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public AttendanceRecord scanQr(@RequestBody QrReq req) {
        return attendanceService.scanQr(req.token());
    }

    record CheckReq(UUID memberId, String notes) {}
    record QrReq(String token) {}
}
