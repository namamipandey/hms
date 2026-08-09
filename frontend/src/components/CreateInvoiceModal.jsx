import { useState, useEffect } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import { patientAPI, billingAPI } from '../api';

const emptyItem = { description: '', code: '', quantity: 1, price: 0 };

export default function CreateInvoiceModal({ isOpen, onClose, onCreated }) {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [insurancePct, setInsurancePct] = useState(70);
  const [items, setItems] = useState([{ ...emptyItem }]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      patientAPI.getAll()
        .then((res) => setPatients(res.data || []))
        .catch(() => setPatients([]));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalAmount = items.reduce((sum, it) => sum + (it.quantity * it.price), 0);
  const insuranceCoverage = totalAmount * (insurancePct / 100);
  const patientResponsibility = totalAmount - insuranceCoverage;

  function handlePatientChange(e) {
    const id = e.target.value;
    setPatientId(id);
    const p = patients.find((pt) => String(pt.id) === id);
    setPatientName(p ? p.name : '');
  }

  function updateItem(index, field, value) {
    setItems((prev) => prev.map((it, i) =>
      i === index ? { ...it, [field]: field === 'quantity' || field === 'price' ? Number(value) || 0 : value } : it
    ));
  }

  function addItem() {
    setItems((prev) => [...prev, { ...emptyItem }]);
  }

  function removeItem(index) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!patientId) { setError('Please select a patient'); return; }
    const hasValidItem = items.some((it) => it.description.trim() && it.price > 0);
    if (!hasValidItem) { setError('Add at least one item with a description and price'); return; }

    setSubmitting(true);
    try {
      const payload = {
        invoiceNumber: 'INV-' + Date.now(),
        patientId: Number(patientId),
        patientName,
        totalAmount,
        insuranceCoverage,
        patientResponsibility,
        status,
        items: items.filter((it) => it.description.trim()).map((it) => ({
          description: it.description,
          code: it.code,
          quantity: it.quantity,
          price: it.price,
          total: it.quantity * it.price,
        })),
      };
      const res = await billingAPI.create(payload);
      onCreated(res.data);
      // Reset form
      setPatientId('');
      setPatientName('');
      setStatus('PENDING');
      setInsurancePct(70);
      setItems([{ ...emptyItem }]);
      onClose();
    } catch {
      setError('Failed to create invoice. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Invoice</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        {error && <div className="modal-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="modal-form-grid">
            <div className="form-group">
              <label>Patient</label>
              <select value={patientId} onChange={handlePatientChange} required>
                <option value="">Select a patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    P{String(p.id).padStart(3, '0')} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="OVERDUE">Overdue</option>
              </select>
            </div>
            <div className="form-group">
              <label>Insurance Coverage %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={insurancePct}
                onChange={(e) => setInsurancePct(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="invoice-items-section">
            <h4>Line Items</h4>
            {items.map((it, idx) => (
              <div key={idx} className="invoice-item-row">
                <input
                  type="text"
                  placeholder="Description"
                  value={it.description}
                  onChange={(e) => updateItem(idx, 'description', e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Code"
                  value={it.code}
                  onChange={(e) => updateItem(idx, 'code', e.target.value)}
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={it.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Price"
                  value={it.price || ''}
                  onChange={(e) => updateItem(idx, 'price', e.target.value)}
                />
                <button type="button" className="invoice-item-remove" onClick={() => removeItem(idx)} disabled={items.length <= 1}>
                  <Minus size={14} />
                </button>
              </div>
            ))}
            <button type="button" className="btn-outline" style={{ marginTop: 4, fontSize: 13 }} onClick={addItem}>
              <Plus size={14} /> Add Item
            </button>
          </div>

          <div className="invoice-totals">
            <div className="total-row"><span>Total Amount</span><span>${totalAmount.toFixed(2)}</span></div>
            <div className="total-row green"><span>Insurance Coverage ({insurancePct}%)</span><span>-${insuranceCoverage.toFixed(2)}</span></div>
            <div className="total-row bold"><span>Patient Responsibility</span><span>${patientResponsibility.toFixed(2)}</span></div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-action" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
