-- April 2026 seed data
INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(1, 'Dr. Sarah Johnson', '2026-04-11', '09:00:00', 'CONFIRMED', 'Consultation');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(2, 'Dr. Michael Chen', '2026-04-11', '10:30:00', 'CONFIRMED', 'Follow-up');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(3, 'Dr. Sarah Johnson', '2026-04-11', '14:00:00', 'SCHEDULED', 'Emergency');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(1, 'Dr. Michael Chen', '2026-04-14', '11:00:00', 'CONFIRMED', 'Check-up');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(4, 'Dr. Sarah Johnson', '2026-04-14', '15:30:00', 'SCHEDULED', 'Consultation');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(2, 'Dr. Sarah Johnson', '2026-04-18', '09:30:00', 'CONFIRMED', 'Follow-up');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(3, 'Dr. Michael Chen', '2026-04-22', '13:00:00', 'SCHEDULED', 'Consultation');

INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(1, 'Dr. Sarah Johnson', '2026-04-25', '10:00:00', 'CONFIRMED', 'Follow-up');

-- May 2026 (so navigation shows data in next month too)
INSERT INTO appointments (patient_id, doctor_name, appointment_date, appointment_time, status, appointment_type) VALUES
(2, 'Dr. Michael Chen', '2026-05-05', '11:00:00', 'SCHEDULED', 'Check-up');
