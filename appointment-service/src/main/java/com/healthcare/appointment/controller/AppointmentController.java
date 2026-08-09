package com.healthcare.appointment.controller;

import com.healthcare.appointment.client.PatientClient;
import com.healthcare.appointment.model.Appointment;
import com.healthcare.appointment.repository.AppointmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentRepository appointmentRepository;
    private final PatientClient patientClient;

    public AppointmentController(AppointmentRepository appointmentRepository, PatientClient patientClient) {
        this.appointmentRepository = appointmentRepository;
        this.patientClient = patientClient;
    }

    @PostMapping
    public ResponseEntity<?> createAppointment(@RequestBody Appointment appointment) {
        try {
            // Verify patient exists using Feign client
            Map<String, Object> patient = patientClient.getPatientById(appointment.getPatientId());

            if (patient == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Patient not found with id: " + appointment.getPatientId()));
            }

            Appointment saved = appointmentRepository.save(appointment);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Patient not found with id: " + appointment.getPatientId()));
        }
    }

    @GetMapping
    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(@PathVariable Long id) {
        return appointmentRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get all appointments for a given month.
     * Usage: GET /api/appointments/by-month?year=2026&month=4
     */
    @GetMapping("/by-month")
    public List<Appointment> getByMonth(
            @RequestParam int year,
            @RequestParam int month) {
        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();
        return appointmentRepository.findByAppointmentDateBetween(start, end);
    }

    /**
     * Get all appointments for a specific date.
     * Usage: GET /api/appointments/by-date?date=2026-04-11
     */
    @GetMapping("/by-date")
    public List<Appointment> getByDate(@RequestParam LocalDate date) {
        return appointmentRepository.findByAppointmentDate(date);
    }

    /**
     * Get all appointments for a specific patient.
     * Usage: GET /api/appointments/patient/1
     */
    @GetMapping("/patient/{patientId}")
    public List<Appointment> getByPatientId(@PathVariable Long patientId) {
        return appointmentRepository.findByPatientId(patientId);
    }

    /**
     * Partial update — only overwrites fields that are present in the request body.
     * Prevents accidental data loss from null fields.
     */
    @PutMapping("/{id}")
    public ResponseEntity<Appointment> updateAppointment(@PathVariable Long id, @RequestBody Appointment updates) {
        return appointmentRepository.findById(id)
                .map(existing -> {
                    if (updates.getDoctorName() != null)       existing.setDoctorName(updates.getDoctorName());
                    if (updates.getAppointmentDate() != null)  existing.setAppointmentDate(updates.getAppointmentDate());
                    if (updates.getAppointmentTime() != null)  existing.setAppointmentTime(updates.getAppointmentTime());
                    if (updates.getStatus() != null)           existing.setStatus(updates.getStatus());
                    if (updates.getAppointmentType() != null)  existing.setAppointmentType(updates.getAppointmentType());
                    if (updates.getPatientId() != null)        existing.setPatientId(updates.getPatientId());
                    return ResponseEntity.ok(appointmentRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        if (appointmentRepository.existsById(id)) {
            appointmentRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
