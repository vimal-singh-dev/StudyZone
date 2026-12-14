package com.studyzone.modules.workspace;

import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.branches.BranchRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Service
public class WorkspaceService {
    private final BranchRepository branchRepository;
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final RoomRepository roomRepository;

    public WorkspaceService(BranchRepository branchRepository, BuildingRepository buildingRepository,
                            FloorRepository floorRepository, RoomRepository roomRepository) {
        this.branchRepository = branchRepository;
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.roomRepository = roomRepository;
    }

    public List<BuildingNode> getTree(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        branchRepository.findByIdAndTenantId(branchId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
        return buildingRepository.findByTenantIdAndBranchIdOrderByCreatedAtAsc(tenantId, branchId)
                .stream()
                .map(b -> new BuildingNode(
                        b.getId(), b.getName(),
                        floorRepository.findByTenantIdAndBuildingIdOrderByLevelNumberAsc(tenantId, b.getId())
                                .stream()
                                .map(f -> new FloorNode(
                                        f.getId(), f.getName(), f.getLevelNumber(),
                                        roomRepository.findByTenantIdAndFloorIdOrderByCreatedAtAsc(tenantId, f.getId())
                                                .stream()
                                                .map(r -> new RoomNode(r.getId(), r.getName(), r.getRoomType(),
                                                        r.getWidthPx(), r.getHeightPx(), r.getGridSize(), r.isHasAc()))
                                                .toList()
                                ))
                                .toList()
                ))
                .toList();
    }

    @Transactional
    public Building createBuilding(CreateBuildingRequest req) {
        UUID tenantId = TenantContext.tenantId();
        branchRepository.findByIdAndTenantId(req.branchId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Branch not found"));
        Building b = new Building();
        b.setTenantId(tenantId);
        b.setBranchId(req.branchId());
        b.setName(req.name().trim());
        return buildingRepository.save(b);
    }

    @Transactional
    public Floor createFloor(CreateFloorRequest req) {
        UUID tenantId = TenantContext.tenantId();
        buildingRepository.findByIdAndTenantId(req.buildingId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Building not found"));
        Floor f = new Floor();
        f.setTenantId(tenantId);
        f.setBuildingId(req.buildingId());
        f.setName(req.name().trim());
        f.setLevelNumber(req.levelNumber() != null ? req.levelNumber() : 1);
        return floorRepository.save(f);
    }

    @Transactional
    public Room createRoom(CreateRoomRequest req) {
        UUID tenantId = TenantContext.tenantId();
        floorRepository.findByIdAndTenantId(req.floorId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Floor not found"));
        Room r = new Room();
        r.setTenantId(tenantId);
        r.setFloorId(req.floorId());
        r.setName(req.name().trim());
        if (req.roomType() != null) r.setRoomType(req.roomType());
        if (req.widthPx() != null) r.setWidthPx(req.widthPx());
        if (req.heightPx() != null) r.setHeightPx(req.heightPx());
        if (req.gridSize() != null) r.setGridSize(req.gridSize());
        if (req.hasAc() != null) r.setHasAc(req.hasAc());
        return roomRepository.save(r);
    }

    public record RoomNode(UUID id, String name, String roomType, int widthPx, int heightPx, int gridSize, boolean hasAc) {}
    public record FloorNode(UUID id, String name, int levelNumber, List<RoomNode> rooms) {}
    public record BuildingNode(UUID id, String name, List<FloorNode> floors) {}
    public record CreateBuildingRequest(@NotNull UUID branchId, @NotBlank String name) {}
    public record CreateFloorRequest(@NotNull UUID buildingId, @NotBlank String name, Integer levelNumber) {}
    public record CreateRoomRequest(@NotNull UUID floorId, @NotBlank String name, String roomType,
                                    Integer widthPx, Integer heightPx, Integer gridSize, Boolean hasAc) {}
}

@RestController
@RequestMapping("/api/v1/workspace")
class WorkspaceController {
    private final WorkspaceService workspaceService;

    WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @GetMapping("/tree")
    public List<WorkspaceService.BuildingNode> tree(@RequestParam UUID branchId) {
        return workspaceService.getTree(branchId);
    }

    @PostMapping("/buildings")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Building createBuilding(@Valid @RequestBody WorkspaceService.CreateBuildingRequest req) {
        return workspaceService.createBuilding(req);
    }

    @PostMapping("/floors")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Floor createFloor(@Valid @RequestBody WorkspaceService.CreateFloorRequest req) {
        return workspaceService.createFloor(req);
    }

    @PostMapping("/rooms")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER')")
    public Room createRoom(@Valid @RequestBody WorkspaceService.CreateRoomRequest req) {
        return workspaceService.createRoom(req);
    }
}
