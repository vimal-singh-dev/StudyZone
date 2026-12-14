package com.studyzone.modules.reservations;

import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class ReservationService {
    private final ReservationRepository reservationRepository;

    public ReservationService(ReservationRepository reservationRepository) {
        this.reservationRepository = reservationRepository;
    }

    public List<Reservation> list(UUID branchId) {
        return reservationRepository.findByTenantIdAndBranchIdOrderByCreatedAtDesc(TenantContext.tenantId(), branchId);
    }

    @Transactional
    public Reservation create(CreateReservationRequest req) {
        Reservation r = new Reservation();
        r.setTenantId(TenantContext.tenantId());
        r.setBranchId(req.branchId());
        r.setSeatId(req.seatId());
        r.setShiftId(req.shiftId());
        r.setApplicantName(req.applicantName().trim());
        r.setApplicantMobile(req.applicantMobile().trim());
        r.setDesiredStartDate(req.desiredStartDate() != null ? req.desiredStartDate() : LocalDate.now());
        r.setStatus(req.seatId() != null ? "HOLD" : "WAITLIST");
        r.setHoldExpiresAt(req.seatId() != null ? Instant.now().plus(24, ChronoUnit.HOURS) : null);
        return reservationRepository.save(r);
    }

    @Transactional
    public Reservation updateStatus(UUID id, String status) {
        Reservation r = reservationRepository.findByIdAndTenantId(id, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));
        r.setStatus(status);
        return reservationRepository.save(r);
    }

    @Scheduled(fixedDelay = 300_000)
    @Transactional
    public void expireStaleHolds() {
        var stale = reservationRepository.findByStatusAndHoldExpiresAtBefore("HOLD", Instant.now());
        stale.forEach(r -> r.setStatus("EXPIRED"));
        if (!stale.isEmpty()) reservationRepository.saveAll(stale);
    }

    public record CreateReservationRequest(@NotNull UUID branchId, UUID seatId, UUID shiftId,
                                           @NotBlank String applicantName, @NotBlank String applicantMobile,
                                           LocalDate desiredStartDate) {}
}

@RestController
@RequestMapping("/api/v1/reservations")
class ReservationController {
    private final ReservationService service;

    ReservationController(ReservationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Reservation> list(@RequestParam UUID branchId) {
        return service.list(branchId);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Reservation create(@Valid @RequestBody ReservationService.CreateReservationRequest req) {
        return service.create(req);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','RECEPTIONIST')")
    public Reservation updateStatus(@PathVariable UUID id, @RequestBody StatusReq req) {
        return service.updateStatus(id, req.status());
    }

    record StatusReq(String status) {}
}
