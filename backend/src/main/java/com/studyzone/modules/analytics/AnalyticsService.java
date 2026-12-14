package com.studyzone.modules.analytics;

import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.attendance.AttendanceRecord;
import com.studyzone.modules.attendance.AttendanceRepository;
import com.studyzone.modules.billing.Invoice;
import com.studyzone.modules.billing.InvoiceRepository;
import com.studyzone.modules.expenses.Expense;
import com.studyzone.modules.expenses.ExpenseRepository;
import com.studyzone.modules.members.MemberRepository;
import com.studyzone.modules.payments.Payment;
import com.studyzone.modules.payments.PaymentRepository;
import com.studyzone.modules.scheduling.SeatAllocation;
import com.studyzone.modules.scheduling.SeatAllocationRepository;
import com.studyzone.modules.seating.Seat;
import com.studyzone.modules.seating.SeatRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AnalyticsService {
    private final SeatRepository seatRepository;
    private final SeatAllocationRepository allocationRepository;
    private final AttendanceRepository attendanceRepository;
    private final MemberRepository memberRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final ExpenseRepository expenseRepository;

    public AnalyticsService(SeatRepository seatRepository, SeatAllocationRepository allocationRepository,
                            AttendanceRepository attendanceRepository, MemberRepository memberRepository,
                            InvoiceRepository invoiceRepository, PaymentRepository paymentRepository,
                            ExpenseRepository expenseRepository) {
        this.seatRepository = seatRepository;
        this.allocationRepository = allocationRepository;
        this.attendanceRepository = attendanceRepository;
        this.memberRepository = memberRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.expenseRepository = expenseRepository;
    }

    public OverviewKpis getOverview(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        List<Seat> seats = seatRepository.findByTenantIdAndBranchIdOrderBySeatCodeAsc(tenantId, branchId);
        long totalSeats = seats.size();
        long maintenanceSeats = seats.stream().filter(s -> "MAINTENANCE".equals(s.getPhysicalStatus())).count();
        long assignedSeats = allocationRepository.findByTenantIdAndBranchIdAndStatus(tenantId, branchId, "ACTIVE")
                .stream().map(a -> a.getSeatId()).distinct().count();
        long availableSeats = Math.max(0, totalSeats - maintenanceSeats - assignedSeats);
        long physicallyOccupied = attendanceRepository.countByTenantIdAndBranchIdAndCheckOutAtIsNull(tenantId, branchId);
        long totalMembers = memberRepository.findByTenantIdAndBranchIdOrderByCreatedAtDesc(tenantId, branchId).size();

        List<Invoice> invoices = invoiceRepository.findByTenantIdAndBranchIdOrderByCreatedAtDesc(tenantId, branchId);
        BigDecimal invoicedRevenue = invoices.stream().map(Invoice::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstandingFees = invoices.stream()
                .map(i -> i.getTotalAmount().subtract(i.getPaidAmount()).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal collectedRevenue = paymentRepository.findByTenantIdAndBranchIdOrderByPaidAtDesc(tenantId, branchId)
                .stream().filter(p -> "COMPLETED".equals(p.getStatus()))
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalExpenses = expenseRepository.findByTenantIdAndBranchIdOrderByExpenseDateDesc(tenantId, branchId)
                .stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal operatingProfit = collectedRevenue.subtract(totalExpenses);

        return new OverviewKpis(totalSeats, assignedSeats, availableSeats, maintenanceSeats,
                physicallyOccupied, totalMembers, invoicedRevenue, collectedRevenue,
                outstandingFees, totalExpenses, operatingProfit);
    }

    public DashboardHubMetrics getDashboardHub(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        List<Seat> seats = seatRepository.findByTenantIdAndBranchIdOrderBySeatCodeAsc(tenantId, branchId);
        List<SeatAllocation> activeAllocs = allocationRepository.findByTenantIdAndBranchIdAndStatus(tenantId, branchId, "ACTIVE");
        Set<UUID> assignedSeatIds = new HashSet<>();
        for (SeatAllocation sa : activeAllocs) assignedSeatIds.add(sa.getSeatId());

        long totalSeats = seats.size();
        long assignedCount = assignedSeatIds.size();
        double overallOccupancyPct = totalSeats == 0 ? 0.0 : Math.round((assignedCount * 1000.0) / totalSeats) / 10.0;

        // Group seats by zoneName (falling back to seatType)
        Map<String, List<Seat>> byZone = new LinkedHashMap<>();
        for (Seat s : seats) {
            String z = (s.getZoneName() != null && !s.getZoneName().isBlank()) ? s.getZoneName() : s.getSeatType();
            byZone.computeIfAbsent(z, k -> new ArrayList<>()).add(s);
        }
        List<ZoneSummary> zones = byZone.entrySet().stream().map(e -> {
            long total = e.getValue().size();
            long occ = e.getValue().stream().filter(s -> assignedSeatIds.contains(s.getId())).count();
            long avail = Math.max(0, total - occ);
            double pct = total == 0 ? 0.0 : Math.round((occ * 1000.0) / total) / 10.0;
            return new ZoneSummary(e.getKey(), total, occ, avail, pct);
        }).toList();

        long silentTotal = seats.stream().filter(s -> "CABIN".equals(s.getSeatType()) || "DESK".equals(s.getSeatType())).count();
        long silentOcc = seats.stream().filter(s -> ("CABIN".equals(s.getSeatType()) || "DESK".equals(s.getSeatType())) && assignedSeatIds.contains(s.getId())).count();
        double silentZoneUsagePct = silentTotal == 0 ? 0.0 : Math.round((silentOcc * 1000.0) / silentTotal) / 10.0;

        List<AttendanceRecord> attendance = attendanceRepository.findByTenantIdAndBranchIdOrderByCheckInAtDesc(tenantId, branchId);
        long activeCheckIns = attendance.stream().filter(a -> a.getCheckOutAt() == null).count();
        double avgSessionHours = attendance.stream()
                .filter(a -> a.getDurationMinutes() != null)
                .mapToInt(AttendanceRecord::getDurationMinutes)
                .average()
                .orElse(0.0) / 60.0;
        avgSessionHours = Math.round(avgSessionHours * 10.0) / 10.0;

        int focusScore = totalSeats == 0 ? 0 : (int) Math.min(100, Math.round((overallOccupancyPct * 0.6) + (Math.min(avgSessionHours, 5.0) * 8.0)));

        ZoneId ist = ZoneId.of("Asia/Kolkata");
        int morning = 0, afternoon = 0, evening = 0, lateNight = 0;
        for (AttendanceRecord r : attendance) {
            int hr = r.getCheckInAt().atZone(ist).getHour();
            if (hr >= 5 && hr < 12) morning++;
            else if (hr >= 12 && hr < 17) afternoon++;
            else if (hr >= 17 && hr < 21) evening++;
            else lateNight++;
        }
        List<WaveBucket> hourlyWave = List.of(
                new WaveBucket("MORNING", morning),
                new WaveBucket("AFTERNOON", afternoon),
                new WaveBucket("EVENING", evening),
                new WaveBucket("LATE NIGHT", lateNight)
        );

        // 30-day study hours trend from real attendance
        LocalDate today = LocalDate.now(ist);
        Map<LocalDate, Double> dailyHours = new LinkedHashMap<>();
        for (int i = 29; i >= 0; i--) {
            dailyHours.put(today.minusDays(i), 0.0);
        }
        Instant thirtyDaysAgo = Instant.now().minus(30, ChronoUnit.DAYS);
        for (AttendanceRecord r : attendance) {
            if (r.getCheckInAt().isAfter(thirtyDaysAgo)) {
                LocalDate d = r.getCheckInAt().atZone(ist).toLocalDate();
                if (dailyHours.containsKey(d)) {
                    double hrs = (r.getDurationMinutes() != null ? r.getDurationMinutes() : 60) / 60.0;
                    dailyHours.put(d, Math.round((dailyHours.get(d) + hrs) * 10.0) / 10.0);
                }
            }
        }
        List<TrendPoint> thirtyDayTrend = dailyHours.entrySet().stream()
                .map(e -> new TrendPoint(e.getKey().toString().substring(5), e.getValue()))
                .toList();

        return new DashboardHubMetrics(
                totalSeats, assignedCount, Math.max(0, totalSeats - assignedCount),
                overallOccupancyPct, silentZoneUsagePct, avgSessionHours, activeCheckIns, focusScore,
                zones, hourlyWave, thirtyDayTrend
        );
    }

    public record ZoneSummary(String name, long totalSeats, long occupiedSeats, long availableSeats, double occupancyPct) {}
    public record WaveBucket(String period, int checkIns) {}
    public record TrendPoint(String date, double hours) {}
    public record DashboardHubMetrics(
            long totalSeats, long assignedSeats, long availableSeats,
            double overallOccupancyPct, double silentZoneUsagePct, double avgSessionHours,
            long activeCheckIns, int focusScore,
            List<ZoneSummary> zones, List<WaveBucket> hourlyWave, List<TrendPoint> thirtyDayTrend
    ) {}

    public record OverviewKpis(
            long totalSeats,
            long assignedSeats,
            long availableSeats,
            long maintenanceSeats,
            long physicallyOccupied,
            long totalMembers,
            BigDecimal invoicedRevenue,
            BigDecimal collectedRevenue,
            BigDecimal outstandingFees,
            BigDecimal totalExpenses,
            BigDecimal operatingProfit
    ) {}
}

@RestController
@RequestMapping("/api/v1/analytics")
class AnalyticsController {
    private final AnalyticsService analyticsService;

    AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public AnalyticsService.OverviewKpis overview(@RequestParam UUID branchId) {
        return analyticsService.getOverview(branchId);
    }

    @GetMapping("/dashboard")
    public AnalyticsService.DashboardHubMetrics dashboard(@RequestParam UUID branchId) {
        return analyticsService.getDashboardHub(branchId);
    }

    @GetMapping("/export.csv")
    public ResponseEntity<String> exportCsv(@RequestParam UUID branchId) {
        var k = analyticsService.getOverview(branchId);
        String csv = "metric,value\n" +
                "totalSeats," + k.totalSeats() + "\n" +
                "assignedSeats," + k.assignedSeats() + "\n" +
                "availableSeats," + k.availableSeats() + "\n" +
                "physicallyOccupied," + k.physicallyOccupied() + "\n" +
                "totalMembers," + k.totalMembers() + "\n" +
                "invoicedRevenue," + k.invoicedRevenue() + "\n" +
                "collectedRevenue," + k.collectedRevenue() + "\n" +
                "outstandingFees," + k.outstandingFees() + "\n" +
                "totalExpenses," + k.totalExpenses() + "\n" +
                "operatingProfit," + k.operatingProfit() + "\n";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=studyzone-analytics.csv")
                .contentType(MediaType.TEXT_PLAIN)
                .body(csv);
    }
}
