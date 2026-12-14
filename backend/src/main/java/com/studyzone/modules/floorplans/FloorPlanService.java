package com.studyzone.modules.floorplans;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ConflictException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.seating.Seat;
import com.studyzone.modules.seating.SeatRepository;
import com.studyzone.modules.workspace.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@Service
public class FloorPlanService {
    private static final Set<String> SEAT_TYPES = Set.of(
            "DESK", "CABIN", "ACCESSIBLE_DESK", "SHARED_TABLE", "GROUP_POD", "COMPUTER_LAB", "CHAIR"
    );

    private final FloorPlanRepository floorPlanRepository;
    private final RoomRepository roomRepository;
    private final FloorRepository floorRepository;
    private final BuildingRepository buildingRepository;
    private final SeatRepository seatRepository;
    private final ObjectMapper objectMapper;

    public FloorPlanService(FloorPlanRepository floorPlanRepository, RoomRepository roomRepository,
                            FloorRepository floorRepository, BuildingRepository buildingRepository,
                            SeatRepository seatRepository, ObjectMapper objectMapper) {
        this.floorPlanRepository = floorPlanRepository;
        this.roomRepository = roomRepository;
        this.floorRepository = floorRepository;
        this.buildingRepository = buildingRepository;
        this.seatRepository = seatRepository;
        this.objectMapper = objectMapper;
    }

    public FloorPlanDto getLatest(UUID roomId) {
        UUID tenantId = TenantContext.tenantId();
        roomRepository.findByIdAndTenantId(roomId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        return floorPlanRepository.findByTenantIdAndRoomIdOrderByVersionNumberDesc(tenantId, roomId)
                .stream().findFirst().map(FloorPlanDto::from)
                .orElseGet(() -> new FloorPlanDto(null, roomId, 0, "EMPTY", "[]", null, 0));
    }

    public List<FloorPlanDto> history(UUID roomId) {
        UUID tenantId = TenantContext.tenantId();
        return floorPlanRepository.findByTenantIdAndRoomIdOrderByVersionNumberDesc(tenantId, roomId)
                .stream().map(FloorPlanDto::from).toList();
    }

    @Transactional
    public FloorPlanDto saveDraft(SaveFloorPlanRequest req) {
        UUID tenantId = TenantContext.tenantId();
        roomRepository.findByIdAndTenantId(req.roomId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        Optional<FloorPlan> existingDraft = floorPlanRepository
                .findFirstByTenantIdAndRoomIdAndStatusOrderByVersionNumberDesc(tenantId, req.roomId(), "DRAFT");

        FloorPlan fp;
        if (existingDraft.isPresent()) {
            fp = existingDraft.get();
            if (req.expectedVersion() != null && fp.getVersion() != req.expectedVersion()) {
                throw new ConflictException("Floor plan was modified by another user. Reload and try again.");
            }
            fp.setElementsJson(req.elementsJson());
        } else {
            int nextVersion = floorPlanRepository.findByTenantIdAndRoomIdOrderByVersionNumberDesc(tenantId, req.roomId())
                    .stream().mapToInt(FloorPlan::getVersionNumber).max().orElse(0) + 1;
            fp = new FloorPlan();
            fp.setTenantId(tenantId);
            fp.setRoomId(req.roomId());
            fp.setVersionNumber(nextVersion);
            fp.setStatus("DRAFT");
            fp.setElementsJson(req.elementsJson());
            fp.setCreatedBy(TenantContext.userId());
        }
        return FloorPlanDto.from(floorPlanRepository.save(fp));
    }

    @Transactional
    public FloorPlanDto publish(UUID floorPlanId) {
        UUID tenantId = TenantContext.tenantId();
        FloorPlan fp = floorPlanRepository.findByIdAndTenantId(floorPlanId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Floor plan not found"));

        Room room = roomRepository.findByIdAndTenantId(fp.getRoomId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        Floor floor = floorRepository.findByIdAndTenantId(room.getFloorId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Floor not found"));
        Building building = buildingRepository.findByIdAndTenantId(floor.getBuildingId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Building not found"));

        List<FloorElement> elements;
        try {
            elements = objectMapper.readValue(fp.getElementsJson(), new TypeReference<>() {});
        } catch (Exception e) {
            throw new BusinessRuleException("Invalid floor plan elements JSON");
        }

        Map<String, Seat> existingByCode = new HashMap<>();
        for (Seat s : seatRepository.findByTenantIdAndRoomIdOrderBySeatCodeAsc(tenantId, room.getId())) {
            existingByCode.put(s.getSeatCode(), s);
        }

        for (FloorElement el : elements) {
            if (el.type() != null && SEAT_TYPES.contains(el.type().toUpperCase()) && el.label() != null && !el.label().isBlank()) {
                String code = el.label().trim().toUpperCase();
                Seat seat = existingByCode.getOrDefault(code, new Seat());
                seat.setTenantId(tenantId);
                seat.setBranchId(building.getBranchId());
                seat.setRoomId(room.getId());
                seat.setSeatCode(code);
                seat.setSeatType(el.type().toUpperCase());
                seat.setZoneName(el.zone());
                seat.setHasPower(el.hasPower() == null || el.hasPower());
                seat.setHasAc(el.hasAc() != null ? el.hasAc() : room.isHasAc());
                seat.setAccessible("ACCESSIBLE_DESK".equalsIgnoreCase(el.type()));
                seat.setXPos(el.x());
                seat.setYPos(el.y());
                seat.setWidth(el.width() > 0 ? el.width() : 56);
                seat.setHeight(el.height() > 0 ? el.height() : 48);
                seat.setRotation(el.rotation());
                seatRepository.save(seat);
            }
        }

        fp.setStatus("PUBLISHED");
        fp.setPublishedAt(Instant.now());
        return FloorPlanDto.from(floorPlanRepository.save(fp));
    }

    @Transactional
    public FloorPlanDto restoreVersion(UUID floorPlanId) {
        UUID tenantId = TenantContext.tenantId();
        FloorPlan source = floorPlanRepository.findByIdAndTenantId(floorPlanId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Floor plan version not found"));
        return saveDraft(new SaveFloorPlanRequest(source.getRoomId(), source.getElementsJson(), null));
    }

    public record FloorElement(String id, String type, String label, String zone, double x, double y,
                               double width, double height, double rotation, Boolean hasPower, Boolean hasAc) {}

    public record SaveFloorPlanRequest(@NotNull UUID roomId, @NotNull String elementsJson, Long expectedVersion) {}

    public record FloorPlanDto(UUID id, UUID roomId, int versionNumber, String status,
                               String elementsJson, Instant publishedAt, long version) {
        static FloorPlanDto from(FloorPlan fp) {
            return new FloorPlanDto(fp.getId(), fp.getRoomId(), fp.getVersionNumber(), fp.getStatus(),
                    fp.getElementsJson(), fp.getPublishedAt(), fp.getVersion());
        }
    }
}

@RestController
@RequestMapping("/api/v1/floor-plans")
class FloorPlanController {
    private final FloorPlanService floorPlanService;

    FloorPlanController(FloorPlanService floorPlanService) {
        this.floorPlanService = floorPlanService;
    }

    @GetMapping("/room/{roomId}")
    public FloorPlanService.FloorPlanDto getLatest(@PathVariable UUID roomId) {
        return floorPlanService.getLatest(roomId);
    }

    @GetMapping("/room/{roomId}/history")
    public List<FloorPlanService.FloorPlanDto> history(@PathVariable UUID roomId) {
        return floorPlanService.history(roomId);
    }

    @PostMapping("/draft")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public FloorPlanService.FloorPlanDto saveDraft(@Valid @RequestBody FloorPlanService.SaveFloorPlanRequest req) {
        return floorPlanService.saveDraft(req);
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public FloorPlanService.FloorPlanDto publish(@PathVariable UUID id) {
        return floorPlanService.publish(id);
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public FloorPlanService.FloorPlanDto restore(@PathVariable UUID id) {
        return floorPlanService.restoreVersion(id);
    }
}
