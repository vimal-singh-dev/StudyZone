package com.studyzone.modules.analytics;

import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.attendance.AttendanceRepository;
import com.studyzone.modules.billing.Invoice;
import com.studyzone.modules.billing.InvoiceRepository;
import com.studyzone.modules.expenses.Expense;
import com.studyzone.modules.expenses.ExpenseRepository;
import com.studyzone.modules.members.MemberRepository;
import com.studyzone.modules.payments.Payment;
import com.studyzone.modules.payments.PaymentRepository;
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
import java.util.List;
import java.util.UUID;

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
