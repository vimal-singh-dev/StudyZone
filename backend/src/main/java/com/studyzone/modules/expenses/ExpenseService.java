package com.studyzone.modules.expenses;

import com.studyzone.common.security.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class ExpenseService {
    private final ExpenseRepository expenseRepository;

    public ExpenseService(ExpenseRepository expenseRepository) {
        this.expenseRepository = expenseRepository;
    }

    public List<Expense> list(UUID branchId) {
        UUID tenantId = TenantContext.tenantId();
        return branchId != null
                ? expenseRepository.findByTenantIdAndBranchIdOrderByExpenseDateDesc(tenantId, branchId)
                : expenseRepository.findByTenantIdOrderByExpenseDateDesc(tenantId);
    }

    @Transactional
    public Expense record(CreateExpenseRequest req) {
        Expense e = new Expense();
        e.setTenantId(TenantContext.tenantId());
        e.setBranchId(req.branchId());
        e.setCategory(req.category().trim().toUpperCase());
        e.setAmount(req.amount());
        if (req.expenseDate() != null) e.setExpenseDate(req.expenseDate());
        e.setVendorName(req.vendorName());
        e.setNotes(req.notes());
        e.setRecordedBy(TenantContext.userId());
        return expenseRepository.save(e);
    }

    public record CreateExpenseRequest(@NotNull UUID branchId, @NotBlank String category,
                                       @NotNull @DecimalMin("0.01") BigDecimal amount,
                                       LocalDate expenseDate, String vendorName, String notes) {}
}

@RestController
@RequestMapping("/api/v1/expenses")
class ExpenseController {
    private final ExpenseService expenseService;

    ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @GetMapping
    public List<Expense> list(@RequestParam(required = false) UUID branchId) {
        return expenseService.list(branchId);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER','BRANCH_MANAGER','ACCOUNTANT')")
    public Expense record(@Valid @RequestBody ExpenseService.CreateExpenseRequest req) {
        return expenseService.record(req);
    }
}
