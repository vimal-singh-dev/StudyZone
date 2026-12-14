package com.studyzone.modules.seating;

import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Service
public class SeatService {
    private final SeatRepository seatRepository;

    public SeatService(SeatRepository seatRepository) {
        this.seatRepository = seatRepository;
    }

    public List<Seat> listByBranch(UUID branchId) {
        return seatRepository.findByTenantIdAndBranchIdOrderBySeatCodeAsc(TenantContext.tenantId(), branchId);
    }

    public List<Seat> listByRoom(UUID roomId) {
        return seatRepository.findByTenantIdAndRoomIdOrderBySeatCodeAsc(TenantContext.tenantId(), roomId);
    }

    @Transactional
    public Seat updatePhysicalStatus(UUID seatId, String status) {
        Seat seat = seatRepository.findByIdAndTenantId(seatId, TenantContext.tenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Seat not found"));
        seat.setPhysicalStatus(status);
        return seatRepository.save(seat);
    }
}

@RestController
@RequestMapping("/api/v1/seats")
class SeatController {
    private final SeatService seatService;

    SeatController(SeatService seatService) {
        this.seatService = seatService;
    }

    @GetMapping
    public List<Seat> list(@RequestParam(required = false) UUID branchId,
                           @RequestParam(required = false) UUID roomId) {
        if (roomId != null) return seatService.listByRoom(roomId);
        if (branchId != null) return seatService.listByBranch(branchId);
        return List.of();
    }

    @PatchMapping("/{seatId}/status")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Seat updateStatus(@PathVariable UUID seatId, @RequestBody StatusUpdateRequest req) {
        return seatService.updatePhysicalStatus(seatId, req.physicalStatus());
    }

    record StatusUpdateRequest(String physicalStatus) {}
}
