package com.healthcare.record.controller;

import com.healthcare.record.model.MedicalRecord;
import com.healthcare.record.repository.MedicalRecordRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/records")
public class MedicalRecordController {

    private final MedicalRecordRepository repository;

    public MedicalRecordController(MedicalRecordRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<MedicalRecord> getAll() {
        return repository.findAll();
    }

    @GetMapping("/patient/{patientId}")
    public List<MedicalRecord> getByPatientId(@PathVariable Long patientId) {
        return repository.findByPatientId(patientId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MedicalRecord> getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public MedicalRecord create(@RequestBody MedicalRecord record) {
        return repository.save(record);
    }

    /**
     * Partial update — null-check pattern preserves existing data.
     */
    @PutMapping("/{id}")
    public ResponseEntity<MedicalRecord> update(@PathVariable Long id, @RequestBody MedicalRecord updates) {
        return repository.findById(id)
                .map(existing -> {
                    if (updates.getDiagnosis() != null)    existing.setDiagnosis(updates.getDiagnosis());
                    if (updates.getTreatment() != null)    existing.setTreatment(updates.getTreatment());
                    if (updates.getNotes() != null)        existing.setNotes(updates.getNotes());
                    if (updates.getProviderName() != null) existing.setProviderName(updates.getProviderName());
                    if (updates.getRecordDate() != null)   existing.setRecordDate(updates.getRecordDate());
                    if (updates.getPatientId() != null)    existing.setPatientId(updates.getPatientId());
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
