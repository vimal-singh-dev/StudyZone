package com.studyzone.modules.seating;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "seats")
public class Seat {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "room_id", nullable = false)
    private UUID roomId;

    @Column(name = "seat_code", nullable = false, length = 32)
    private String seatCode;

    @Column(name = "zone_name", length = 64)
    private String zoneName;

    @Column(name = "seat_type", nullable = false, length = 32)
    private String seatType = "DESK";

    @Column(name = "has_power", nullable = false)
    private boolean hasPower = true;

    @Column(name = "has_ac", nullable = false)
    private boolean hasAc = false;

    @Column(name = "is_accessible", nullable = false)
    private boolean accessible = false;

    @Column(name = "physical_status", nullable = false, length = 24)
    private String physicalStatus = "AVAILABLE";

    @Column(name = "x_pos", nullable = false)
    private double xPos = 0;

    @Column(name = "y_pos", nullable = false)
    private double yPos = 0;

    @Column(nullable = false)
    private double width = 56;

    @Column(nullable = false)
    private double height = 48;

    @Column(nullable = false)
    private double rotation = 0;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void onUpdate() { this.updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getRoomId() { return roomId; }
    public void setRoomId(UUID roomId) { this.roomId = roomId; }
    public String getSeatCode() { return seatCode; }
    public void setSeatCode(String seatCode) { this.seatCode = seatCode; }
    public String getZoneName() { return zoneName; }
    public void setZoneName(String zoneName) { this.zoneName = zoneName; }
    public String getSeatType() { return seatType; }
    public void setSeatType(String seatType) { this.seatType = seatType; }
    public boolean isHasPower() { return hasPower; }
    public void setHasPower(boolean hasPower) { this.hasPower = hasPower; }
    public boolean isHasAc() { return hasAc; }
    public void setHasAc(boolean hasAc) { this.hasAc = hasAc; }
    public boolean isAccessible() { return accessible; }
    public void setAccessible(boolean accessible) { this.accessible = accessible; }
    public String getPhysicalStatus() { return physicalStatus; }
    public void setPhysicalStatus(String physicalStatus) { this.physicalStatus = physicalStatus; }
    public double getXPos() { return xPos; }
    public void setXPos(double xPos) { this.xPos = xPos; }
    public double getYPos() { return yPos; }
    public void setYPos(double yPos) { this.yPos = yPos; }
    public double getWidth() { return width; }
    public void setWidth(double width) { this.width = width; }
    public double getHeight() { return height; }
    public void setHeight(double height) { this.height = height; }
    public double getRotation() { return rotation; }
    public void setRotation(double rotation) { this.rotation = rotation; }
}
