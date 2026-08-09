package com.healthcare.patient.controller;

import com.healthcare.patient.model.Patient;
import com.healthcare.patient.repository.PatientRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientRepository patientRepository;

    public PatientController(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    @GetMapping
    public List<Patient> getAllPatients() {
        return patientRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Patient> getPatientById(@PathVariable Long id) {
        return patientRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Patient createPatient(@RequestBody Patient patient) {
        return patientRepository.save(patient);
    }

    /**
     * Partial update — only overwrites fields that are present in the request body.
     * Prevents accidental data loss from null fields.
     */
    @PutMapping("/{id}")
    public ResponseEntity<Patient> updatePatient(@PathVariable Long id, @RequestBody Patient updates) {
        return patientRepository.findById(id)
                .map(existing -> {
                    if (updates.getName() != null)        existing.setName(updates.getName());
                    if (updates.getAge() != 0)            existing.setAge(updates.getAge());
                    if (updates.getGender() != null)      existing.setGender(updates.getGender());
                    if (updates.getPhone() != null)       existing.setPhone(updates.getPhone());
                    if (updates.getEmail() != null)       existing.setEmail(updates.getEmail());
                    if (updates.getDateOfBirth() != null) existing.setDateOfBirth(updates.getDateOfBirth());
                    if (updates.getBloodType() != null)   existing.setBloodType(updates.getBloodType());
                    return ResponseEntity.ok(patientRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePatient(@PathVariable Long id) {
        if (patientRepository.existsById(id)) {
            patientRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
