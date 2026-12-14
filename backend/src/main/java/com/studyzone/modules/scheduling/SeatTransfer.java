package com.studyzone.modules.scheduling;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "seat_transfers")
public class SeatTransfer {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;
    @Column(name = "branch_id", nullable = false)
    private UUID branchId;
    @Column(name = "member_id", nullable = false)
    private UUID memberId;
    @Column(name = "from_seat_id", nullable = false)
    private UUID fromSeatId;
    @Column(name = "to_seat_id", nullable = false)
    private UUID toSeatId;
    private String reason;
    @Column(name = "prorated_adjustment", nullable = false, precision = 12, scale = 2)
    private BigDecimal proratedAdjustment = BigDecimal.ZERO;
    @Column(name = "performed_by")
    private UUID performedBy;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getMemberId() { return memberId; }
    public void setMemberId(UUID memberId) { this.memberId = memberId; }
    public UUID getFromSeatId() { return fromSeatId; }
    public void setFromSeatId(UUID fromSeatId) { this.fromSeatId = fromSeatId; }
    public UUID getToSeatId() { return toSeatId; }
    public void setToSeatId(UUID toSeatId) { this.toSeatId = toSeatId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public BigDecimal getProratedAdjustment() { return proratedAdjustment; }
    public void setProratedAdjustment(BigDecimal proratedAdjustment) { this.proratedAdjustment = proratedAdjustment; }
    public UUID getPerformedBy() { return performedBy; }
    public void setPerformedBy(UUID performedBy) { this.performedBy = performedBy; }
    public Instant getCreatedAt() { return createdAt; }
}
