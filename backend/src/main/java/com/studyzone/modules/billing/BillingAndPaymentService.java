package com.studyzone.modules.billing;

import com.studyzone.common.exception.BusinessRuleException;
import com.studyzone.common.exception.ResourceNotFoundException;
import com.studyzone.common.security.TenantContext;
import com.studyzone.modules.members.Member;
import com.studyzone.modules.members.MemberRepository;
import com.studyzone.modules.payments.Payment;
import com.studyzone.modules.payments.PaymentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BillingAndPaymentService {
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final FinancialLedgerRepository ledgerRepository;
    private final MemberRepository memberRepository;

    public BillingAndPaymentService(InvoiceRepository invoiceRepository, PaymentRepository paymentRepository,
                                    FinancialLedgerRepository ledgerRepository, MemberRepository memberRepository) {
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.ledgerRepository = ledgerRepository;
        this.memberRepository = memberRepository;
    }

    public List<Invoice> listInvoices(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        return branchId != null
                ? invoiceRepository.findByTenantIdAndBranchIdOrderByCreatedAtDesc(tenantId, branchId)
                : invoiceRepository.findByTenantIdOrderByCreatedAtDesc(tenantId);
    }

    public List<Payment> listPayments(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        return branchId != null
                ? paymentRepository.findByTenantIdAndBranchIdOrderByPaidAtDesc(tenantId, branchId)
                : paymentRepository.findByTenantIdOrderByPaidAtDesc(tenantId);
    }

    @Transactional
    public Invoice createInvoice(CreateInvoiceRequest req, String idempotencyKey) {
        UUID tenantId = TenantContext.tenantId();
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            var existing = invoiceRepository.findByTenantIdAndIdempotencyKey(tenantId, idempotencyKey);
            if (existing.isPresent()) return existing.get();
        }
        Member member = memberRepository.findByIdAndTenantId(req.memberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        BigDecimal discount = req.discountAmount() != null ? req.discountAmount() : BigDecimal.ZERO;
        BigDecimal lateFee = req.lateFee() != null ? req.lateFee() : BigDecimal.ZERO;
        BigDecimal total = req.subtotal().subtract(discount).add(lateFee);
        if (total.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessRuleException("Invoice total cannot be negative");
        }

        long seq = invoiceRepository.countByTenantId(tenantId) + 1;
        Invoice inv = new Invoice();
        inv.setTenantId(tenantId);
        inv.setBranchId(member.getBranchId());
        inv.setMemberId(member.getId());
        inv.setMembershipId(req.membershipId());
        inv.setInvoiceNumber(String.format("INV-%05d", seq));
        inv.setIdempotencyKey(idempotencyKey);
        inv.setSubtotal(req.subtotal());
        inv.setDiscountAmount(discount);
        inv.setLateFee(lateFee);
        inv.setTotalAmount(total);
        inv.setDueDate(req.dueDate() != null ? req.dueDate() : LocalDate.now().plusDays(3));
        inv.setStatus(total.compareTo(BigDecimal.ZERO) == 0 ? "PAID" : "UNPAID");
        inv = invoiceRepository.save(inv);

        recordLedger(tenantId, member.getBranchId(), "INVOICE_DEBIT", "INVOICE", inv.getId(), total,
                "Invoice " + inv.getInvoiceNumber());
        return inv;
    }

    @Transactional
    public Payment recordPayment(RecordPaymentRequest req, String idempotencyKey) {
        UUID tenantId = TenantContext.tenantId();
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            var existing = paymentRepository.findByTenantIdAndIdempotencyKey(tenantId, idempotencyKey);
            if (existing.isPresent()) return existing.get();
        }
        Member member = memberRepository.findByIdAndTenantId(req.memberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        Invoice invoice = null;
        if (req.invoiceId() != null) {
            invoice = invoiceRepository.findByIdAndTenantId(req.invoiceId(), tenantId)
                    .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
            BigDecimal newPaid = invoice.getPaidAmount().add(req.amount());
            if (newPaid.compareTo(invoice.getTotalAmount()) > 0) {
                throw new BusinessRuleException("Payment exceeds remaining invoice balance");
            }
            invoice.setPaidAmount(newPaid);
            invoice.setStatus(newPaid.compareTo(invoice.getTotalAmount()) == 0 ? "PAID" : "PARTIAL");
            invoiceRepository.save(invoice);
        }

        long seq = paymentRepository.countByTenantId(tenantId) + 1;
        Payment p = new Payment();
        p.setTenantId(tenantId);
        p.setBranchId(member.getBranchId());
        p.setMemberId(member.getId());
        p.setInvoiceId(req.invoiceId());
        p.setReceiptNumber(String.format("RCPT-%05d", seq));
        p.setIdempotencyKey(idempotencyKey);
        p.setAmount(req.amount());
        p.setMethod(req.method() != null ? req.method().toUpperCase() : "CASH");
        p.setReferenceNo(req.referenceNo());
        p.setCollectedBy(TenantContext.userId());
        p = paymentRepository.save(p);

        recordLedger(tenantId, member.getBranchId(), "PAYMENT_CREDIT", "PAYMENT", p.getId(), req.amount(),
                "Payment " + p.getReceiptNumber() + " (" + p.getMethod() + ")");
        return p;
    }

    @Transactional
    public Payment refund(UUID paymentId, BigDecimal amount, String reason) {
        UUID tenantId = TenantContext.tenantId();
        Payment original = paymentRepository.findByIdAndTenantId(paymentId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        if (amount.compareTo(original.getAmount()) > 0) {
            throw new BusinessRuleException("Refund amount cannot exceed original payment amount");
        }
        original.setStatus("REFUNDED");
        paymentRepository.save(original);

        if (original.getInvoiceId() != null) {
            invoiceRepository.findByIdAndTenantId(original.getInvoiceId(), tenantId).ifPresent(inv -> {
                BigDecimal adjusted = inv.getPaidAmount().subtract(amount).max(BigDecimal.ZERO);
                inv.setPaidAmount(adjusted);
                inv.setStatus(adjusted.compareTo(BigDecimal.ZERO) == 0 ? "UNPAID" : "PARTIAL");
                invoiceRepository.save(inv);
            });
        }

        recordLedger(tenantId, original.getBranchId(), "REFUND_DEBIT", "PAYMENT", original.getId(), amount.negate(),
                "Refund for " + original.getReceiptNumber() + (reason != null ? ": " + reason : ""));
        return original;
    }

    public byte[] generateReceiptPdf(UUID paymentId) {
        UUID tenantId = TenantContext.tenantId();
        Payment p = paymentRepository.findByIdAndTenantId(paymentId, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        Member m = memberRepository.findByIdAndTenantId(p.getMemberId(), tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A5);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 16);
                cs.newLineAtOffset(40, 520);
                cs.showText("StudyZone Payment Receipt");
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(0, -30);
                cs.showText("Receipt No: " + p.getReceiptNumber());
                cs.newLineAtOffset(0, -20);
                cs.showText("Member: " + m.getFullName() + " (" + m.getMemberCode() + ")");
                cs.newLineAtOffset(0, -20);
                cs.showText("Amount Paid: INR " + p.getAmount().toPlainString());
                cs.newLineAtOffset(0, -20);
                cs.showText("Payment Method: " + p.getMethod());
                cs.newLineAtOffset(0, -20);
                cs.showText("Status: " + p.getStatus());
                cs.newLineAtOffset(0, -20);
                cs.showText("Date (UTC): " + p.getPaidAt().toString());
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Failed to generate receipt PDF", e);
        }
    }

    private void recordLedger(UUID tenantId, UUID branchId, String entryType, String refType, UUID refId,
                              BigDecimal amount, String desc) {
        FinancialLedgerEntry entry = new FinancialLedgerEntry();
        entry.setTenantId(tenantId);
        entry.setBranchId(branchId);
        entry.setEntryType(entryType);
        entry.setReferenceType(refType);
        entry.setReferenceId(refId);
        entry.setAmount(amount);
        entry.setDescription(desc);
        entry.setCreatedBy(TenantContext.userId());
        ledgerRepository.save(entry);
    }

    public record CreateInvoiceRequest(@NotNull UUID memberId, UUID membershipId,
                                       @NotNull @DecimalMin("0.00") BigDecimal subtotal,
                                       BigDecimal discountAmount, BigDecimal lateFee, LocalDate dueDate) {}

    public record RecordPaymentRequest(@NotNull UUID memberId, UUID invoiceId,
                                       @NotNull @DecimalMin("0.01") BigDecimal amount,
                                       String method, String referenceNo) {}
}

@RestController
@RequestMapping("/api/v1")
class BillingController {
    private final BillingAndPaymentService service;

    BillingController(BillingAndPaymentService service) {
        this.service = service;
    }

    @GetMapping("/invoices")
    public List<Invoice> listInvoices(@RequestParam(required = false) UUID branchId) {
        return service.listInvoices(branchId);
    }

    @PostMapping("/invoices")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','ACCOUNTANT','RECEPTIONIST')")
    public Invoice createInvoice(@Valid @RequestBody BillingAndPaymentService.CreateInvoiceRequest req,
                                 @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        return service.createInvoice(req, idempotencyKey);
    }

    @GetMapping("/payments")
    public List<Payment> listPayments(@RequestParam(required = false) UUID branchId) {
        return service.listPayments(branchId);
    }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','ACCOUNTANT','RECEPTIONIST')")
    public Payment recordPayment(@Valid @RequestBody BillingAndPaymentService.RecordPaymentRequest req,
                                 @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        return service.recordPayment(req, idempotencyKey);
    }

    @PostMapping("/payments/{id}/refund")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','ACCOUNTANT')")
    public Payment refund(@PathVariable UUID id, @RequestBody RefundReq req) {
        return service.refund(id, req.amount(), req.reason());
    }

    @GetMapping("/payments/{id}/receipt.pdf")
    public ResponseEntity<byte[]> receiptPdf(@PathVariable UUID id) {
        byte[] pdf = service.generateReceiptPdf(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=receipt-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    record RefundReq(@NotNull @DecimalMin("0.01") BigDecimal amount, String reason) {}
}
