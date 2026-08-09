import { useState, useEffect } from 'react';
import { X, Calendar, Clock, User } from 'lucide-react';
import { appointmentAPI, patientAPI } from '../api';

const DOCTORS = ['Dr. Sarah Johnson', 'Dr. Michael Chen', 'Dr. Emily Davis', 'Dr. James Wilson'];
const TYPES = ['Consultation', 'Follow-up', 'Emergency', 'Check-up', 'Procedure'];
const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00',
];

const INITIAL = {
  patientId: '',
  doctorName: 'Dr. Sarah Johnson',
  appointmentDate: '',
  appointmentTime: '09:00',
  appointmentType: 'Consultation',
  status: 'SCHEDULED',
  notes: '',
};

export default function CreateAppointmentModal({ isOpen, onClose, onCreated, defaultDate }) {
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [patients, setPatients] = useState([]);

  // Load patient list for the dropdown
  useEffect(() => {
    if (isOpen) {
      patientAPI.getAll()
        .then((res) => setPatients(res.data || []))
        .catch(() => setPatients([]));
    }
  }, [isOpen]);

  // Set default date from calendar selection
  useEffect(() => {
    if (defaultDate) {
      setForm((prev) => ({ ...prev, appointmentDate: defaultDate }));
    }
  }, [defaultDate]);

  if (!isOpen) return null;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.patientId) {
      setError('Please select a patient.');
      return;
    }
    if (!form.appointmentDate) {
      setError('Please select a date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        patientId: parseInt(form.patientId, 10),
        doctorName: form.doctorName,
        appointmentDate: form.appointmentDate,
        appointmentTime: form.appointmentTime + ':00', // HH:mm → HH:mm:ss
        appointmentType: form.appointmentType,
        status: form.status,
      };
      const res = await appointmentAPI.create(payload);
      onCreated(res.data);
      setForm({ ...INITIAL, appointmentDate: defaultDate || '' });
      onClose();
    } catch (err) {
      if (err.response && err.response.status === 404) {
        setError('Patient not found. Feign validation failed.');
      } else {
        setError('Failed to create appointment. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>New Appointment</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="modal-error">{error}</div>}

          <div className="modal-form-grid">
            {/* Patient Selector */}
            <div className="form-group full-width">
              <label><User size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Patient *</label>
              <select name="patientId" value={form.patientId} onChange={handleChange} required>
                <option value="">Select a patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    P{String(p.id).padStart(3, '0')} — {p.name} ({p.age}y, {p.bloodType || 'N/A'})
                  </option>
                ))}
              </select>
            </div>

            {/* Doctor */}
            <div className="form-group">
              <label>Doctor *</label>
              <select name="doctorName" value={form.doctorName} onChange={handleChange}>
                {DOCTORS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {/* Appointment Type */}
            <div className="form-group">
              <label>Type *</label>
              <select name="appointmentType" value={form.appointmentType} onChange={handleChange}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            {/* Date */}
            <div className="form-group">
              <label><Calendar size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Date *</label>
              <input
                name="appointmentDate"
                type="date"
                value={form.appointmentDate}
                onChange={handleChange}
                required
              />
            </div>

            {/* Time */}
            <div className="form-group">
              <label><Clock size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Time Slot *</label>
              <select name="appointmentTime" value={form.appointmentTime} onChange={handleChange}>
                {TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>{t.replace(/^(\d{2}):(\d{2})$/, (_, h, m) => {
                    const hr = parseInt(h);
                    return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
                  })}</option>
                ))}
              </select>
            </div>

            {/* Notes */}
            <div className="form-group full-width">
              <label>Notes (optional)</label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Brief clinical notes..."
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-action" disabled={saving}>
              {saving ? 'Scheduling...' : 'Schedule Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
