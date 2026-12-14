package com.studyzone.modules.attendance;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "attendance_records")
public class AttendanceRecord {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;
    @Column(name = "branch_id", nullable = false)
    private UUID branchId;
    @Column(name = "member_id", nullable = false)
    private UUID memberId;
    @Column(name = "seat_id")
    private UUID seatId;
    @Column(name = "check_in_at", nullable = false)
    private Instant checkInAt = Instant.now();
    @Column(name = "check_out_at")
    private Instant checkOutAt;
    @Column(name = "duration_minutes")
    private Integer durationMinutes;
    @Column(nullable = false, length = 24)
    private String method = "QR";
    @Column(nullable = false)
    private boolean corrected = false;
    private String notes;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getMemberId() { return memberId; }
    public void setMemberId(UUID memberId) { this.memberId = memberId; }
    public UUID getSeatId() { return seatId; }
    public void setSeatId(UUID seatId) { this.seatId = seatId; }
    public Instant getCheckInAt() { return checkInAt; }
    public void setCheckInAt(Instant checkInAt) { this.checkInAt = checkInAt; }
    public Instant getCheckOutAt() { return checkOutAt; }
    public void setCheckOutAt(Instant checkOutAt) { this.checkOutAt = checkOutAt; }
    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public boolean isCorrected() { return corrected; }
    public void setCorrected(boolean corrected) { this.corrected = corrected; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
