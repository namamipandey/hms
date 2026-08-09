import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { recordAPI, patientAPI } from '../api';

export default function AddRecordModal({ isOpen, onClose, onCreated }) {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({
    patientId: '',
    diagnosis: '',
    treatment: '',
    providerName: 'Dr. Sarah Johnson',
    recordDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      patientAPI.getAll()
        .then((res) => setPatients(res.data || []))
        .catch(() => setPatients([]));
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function formatDateMDY(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.patientId || !form.diagnosis.trim() || !form.treatment.trim() || !form.providerName.trim()) {
      setError('Patient, Diagnosis, Treatment, and Provider are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        patientId: parseInt(form.patientId, 10),
        diagnosis: form.diagnosis.trim(),
        treatment: form.treatment.trim(),
        notes: form.notes.trim() || null,
        providerName: form.providerName.trim(),
        recordDate: formatDateMDY(form.recordDate),
      };
      const res = await recordAPI.create(payload);
      onCreated(res.data);
      setForm({ patientId: '', diagnosis: '', treatment: '', providerName: 'Dr. Sarah Johnson', recordDate: new Date().toISOString().split('T')[0], notes: '' });
      onClose();
    } catch {
      setError('Failed to create record. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Medical Record</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="modal-error">{error}</div>}

          <div className="modal-form-grid">
            <div className="form-group full-width">
              <label>Patient *</label>
              <select name="patientId" value={form.patientId} onChange={handleChange} required>
                <option value="">Select a patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    P{String(p.id).padStart(3, '0')} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Diagnosis *</label>
              <input name="diagnosis" value={form.diagnosis} onChange={handleChange} placeholder="e.g. Hypertension Follow-up" required />
            </div>
            <div className="form-group">
              <label>Treatment *</label>
              <input name="treatment" value={form.treatment} onChange={handleChange} placeholder="e.g. Medication review" required />
            </div>
            <div className="form-group">
              <label>Provider Name *</label>
              <input name="providerName" value={form.providerName} onChange={handleChange} placeholder="e.g. Dr. Sarah Johnson" required />
            </div>
            <div className="form-group">
              <label>Record Date *</label>
              <input name="recordDate" type="date" value={form.recordDate} onChange={handleChange} required />
            </div>
            <div className="form-group full-width">
              <label>Notes</label>
              <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Clinical notes, observations, recommendations..." rows={4} />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-action" disabled={saving}>
              {saving ? 'Saving...' : 'Add Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
