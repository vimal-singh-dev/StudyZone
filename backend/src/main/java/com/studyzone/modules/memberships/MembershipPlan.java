package com.studyzone.modules.memberships;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "membership_plans")
public class MembershipPlan {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;
    @Column(name = "branch_id", nullable = false)
    private UUID branchId;
    @Column(nullable = false, length = 120)
    private String name;
    @Column(name = "duration_unit", nullable = false, length = 24)
    private String durationUnit = "MONTHLY";
    @Column(name = "duration_value", nullable = false)
    private int durationValue = 1;
    @Column(name = "seat_mode", nullable = false, length = 24)
    private String seatMode = "FIXED";
    @Column(name = "seat_tier", nullable = false, length = 32)
    private String seatTier = "STANDARD";
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;
    @Column(name = "joining_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal joiningFee = BigDecimal.ZERO;
    @Column(name = "security_deposit", nullable = false, precision = 12, scale = 2)
    private BigDecimal securityDeposit = BigDecimal.ZERO;
    @Column(name = "grace_days", nullable = false)
    private int graceDays = 3;
    @Column(nullable = false)
    private boolean active = true;
    @Version
    private long version;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDurationUnit() { return durationUnit; }
    public void setDurationUnit(String durationUnit) { this.durationUnit = durationUnit; }
    public int getDurationValue() { return durationValue; }
    public void setDurationValue(int durationValue) { this.durationValue = durationValue; }
    public String getSeatMode() { return seatMode; }
    public void setSeatMode(String seatMode) { this.seatMode = seatMode; }
    public String getSeatTier() { return seatTier; }
    public void setSeatTier(String seatTier) { this.seatTier = seatTier; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getJoiningFee() { return joiningFee; }
    public void setJoiningFee(BigDecimal joiningFee) { this.joiningFee = joiningFee; }
    public BigDecimal getSecurityDeposit() { return securityDeposit; }
    public void setSecurityDeposit(BigDecimal securityDeposit) { this.securityDeposit = securityDeposit; }
    public int getGraceDays() { return graceDays; }
    public void setGraceDays(int graceDays) { this.graceDays = graceDays; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
