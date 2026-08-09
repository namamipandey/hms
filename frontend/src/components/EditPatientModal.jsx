import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { patientAPI } from '../api';

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

/**
 * Converts a display date like "3/15/1985" or an ISO date "1985-03-15"
 * into the HTML date input format "YYYY-MM-DD".
 */
function toInputDate(dateStr) {
  if (!dateStr || dateStr === 'N/A') return '';
  // Already in ISO format
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.substring(0, 10);
  // Display format M/D/YYYY
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const [m, d, y] = parts;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return '';
}

export default function EditPatientModal({ isOpen, patient, onClose, onUpdated }) {
  const [form, setForm] = useState({ name: '', age: '', gender: 'Male', phone: '', email: '', dateOfBirth: '', bloodType: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill form whenever the modal opens with a new patient
  useEffect(() => {
    if (isOpen && patient) {
      setForm({
        name: patient.name || '',
        age: patient.age != null ? String(patient.age) : '',
        gender: patient.gender || 'Male',
        phone: patient.phone === 'N/A' ? '' : (patient.phone || ''),
        email: patient.email === 'N/A' ? '' : (patient.email || ''),
        dateOfBirth: toInputDate(patient.dob),
        bloodType: patient.bloodType === 'N/A' ? '' : (patient.bloodType || ''),
      });
      setError('');
    }
  }, [isOpen, patient]);

  if (!isOpen || !patient) return null;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.age) {
      setError('Name and Age are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        age: parseInt(form.age, 10),
        gender: form.gender,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        bloodType: form.bloodType || null,
      };
      const res = await patientAPI.update(patient.id, payload);
      onUpdated(res.data);
      onClose();
    } catch {
      setError('Failed to update patient. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Patient — {patient.pid}</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="modal-error">{error}</div>}

          <div className="modal-form-grid">
            <div className="form-group">
              <label>Full Name *</label>
              <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. John Smith" required />
            </div>
            <div className="form-group">
              <label>Age *</label>
              <input name="age" type="number" min="0" max="150" value={form.age} onChange={handleChange} placeholder="e.g. 35" required />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select name="gender" value={form.gender} onChange={handleChange}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label>Blood Type</label>
              <select name="bloodType" value={form.bloodType} onChange={handleChange}>
                <option value="">Select...</option>
                {BLOOD_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange} placeholder="(555) 123-4567" />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="patient@email.com" />
            </div>
            <div className="form-group full-width">
              <label>Date of Birth</label>
              <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-action" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
