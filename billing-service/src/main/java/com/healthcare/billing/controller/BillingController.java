package com.healthcare.billing.controller;

import com.healthcare.billing.model.Invoice;
import com.healthcare.billing.repository.InvoiceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final InvoiceRepository repository;

    public BillingController(InvoiceRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Invoice> getAll() {
        return repository.findAll();
    }

    @GetMapping("/patient/{patientId}")
    public List<Invoice> getByPatientId(@PathVariable Long patientId) {
        return repository.findByPatientId(patientId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Invoice> getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Invoice create(@RequestBody Invoice invoice) {
        return repository.save(invoice);
    }

    /**
     * Partial update — only overwrites fields that are present in the request body.
     * Uses 0.0 check for primitive double fields instead of null.
     */
    @PutMapping("/{id}")
    public ResponseEntity<Invoice> update(@PathVariable Long id, @RequestBody Invoice updates) {
        return repository.findById(id)
                .map(existing -> {
                    if (updates.getInvoiceNumber() != null)        existing.setInvoiceNumber(updates.getInvoiceNumber());
                    if (updates.getPatientId() != null)            existing.setPatientId(updates.getPatientId());
                    if (updates.getPatientName() != null)          existing.setPatientName(updates.getPatientName());
                    if (updates.getTotalAmount() != 0.0)           existing.setTotalAmount(updates.getTotalAmount());
                    if (updates.getInsuranceCoverage() != 0.0)     existing.setInsuranceCoverage(updates.getInsuranceCoverage());
                    if (updates.getPatientResponsibility() != 0.0) existing.setPatientResponsibility(updates.getPatientResponsibility());
                    if (updates.getStatus() != null)               existing.setStatus(updates.getStatus());
                    if (updates.getItems() != null && !updates.getItems().isEmpty()) {
                        existing.getItems().clear();
                        existing.getItems().addAll(updates.getItems());
                    }
                    return ResponseEntity.ok(repository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
