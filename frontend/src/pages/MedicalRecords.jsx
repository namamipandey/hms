import { useState, useEffect } from 'react';
import { Plus, Upload, Eye, Download, FileText, Trash2, Users, FlaskConical, Pill, X } from 'lucide-react';
import { recordAPI, patientAPI } from '../api';
import { useToastContext } from '../context/ToastContext';
import AddRecordModal from '../components/AddRecordModal';
import EmptyState from '../components/EmptyState';

const STATUS_CLS = { NORMAL: 'normal-lab', ATTENTION: 'attention-lab', CRITICAL: 'critical-lab' };
const RX_STATUS_CLS = { ACTIVE: 'active-rx', COMPLETED: 'completed-rx', DISCONTINUED: 'discontinued-rx' };
const RX_TYPES = ['Tablet','Capsule','Liquid','Injection','Inhaler','Patch','Cream','Drops','Other'];
const EMPTY_LAB_ROW = { name: '', result: '', reference: '', flag: 'normal' };

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return `${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()}`;
}
function todayISO() { return new Date().toISOString().split('T')[0]; }
function threeMonthsISO() { const d = new Date(); d.setMonth(d.getMonth()+3); return d.toISOString().split('T')[0]; }

// ── Static data ──
const INIT_LABS = [
  { id:1, test:'Complete Blood Count (CBC)', doctor:'Dr. Sarah Johnson', date:'3/15/2026', status:'NORMAL', patientName:'',
    rows:[{name:'WBC',result:'7.2',reference:'4.5-11.0 K/uL',flag:'normal'},{name:'RBC',result:'4.8',reference:'4.2-5.4 M/uL',flag:'normal'},{name:'HGB',result:'14.2',reference:'12.0-16.0 g/dL',flag:'normal'},{name:'PLT',result:'245',reference:'150-400 K/uL',flag:'normal'}] },
  { id:2, test:'Lipid Panel', doctor:'Dr. Michael Chen', date:'3/10/2026', status:'ATTENTION', patientName:'',
    rows:[{name:'Total Cholesterol',result:'215',reference:'<200 mg/dL',flag:'high'},{name:'LDL',result:'138',reference:'<100 mg/dL',flag:'high'},{name:'HDL',result:'52',reference:'>40 mg/dL',flag:'normal'},{name:'Triglycerides',result:'142',reference:'<150 mg/dL',flag:'normal'}] },
  { id:3, test:'HbA1c (Glycated Hemoglobin)', doctor:'Dr. Sarah Johnson', date:'2/20/2026', status:'NORMAL', patientName:'',
    rows:[{name:'HbA1c',result:'5.4%',reference:'<5.7%',flag:'normal'},{name:'eAG',result:'108',reference:'mg/dL',flag:'normal'}] },
  { id:4, test:'Basic Metabolic Panel', doctor:'Dr. Michael Chen', date:'2/05/2026', status:'CRITICAL', patientName:'',
    rows:[{name:'Sodium',result:'142',reference:'136-145 mEq/L',flag:'normal'},{name:'Potassium',result:'5.9',reference:'3.5-5.1 mEq/L',flag:'critical'},{name:'Creatinine',result:'1.1',reference:'0.7-1.2 mg/dL',flag:'normal'},{name:'Glucose',result:'98',reference:'70-100 mg/dL',flag:'normal'}] },
];

const INIT_RX = [
  { id:1, medication:'Lisinopril 10mg', type:'Tablet', dosage:'10mg once daily', instructions:'Take in the morning with or without food', prescriber:'Dr. Michael Chen', startDate:'3/10/2026', endDate:'9/10/2026', refills:5, status:'ACTIVE', patientName:'' },
  { id:2, medication:'Cetirizine 10mg', type:'Tablet', dosage:'10mg once daily as needed', instructions:'Take for allergy symptoms. May cause drowsiness.', prescriber:'Dr. Sarah Johnson', startDate:'3/12/2026', endDate:'6/12/2026', refills:2, status:'ACTIVE', patientName:'' },
  { id:3, medication:'Amoxicillin 500mg', type:'Capsule', dosage:'500mg three times daily', instructions:'Take with food. Complete full course.', prescriber:'Dr. Sarah Johnson', startDate:'2/01/2026', endDate:'2/10/2026', refills:0, status:'COMPLETED', patientName:'' },
  { id:4, medication:'Metformin 500mg', type:'Tablet', dosage:'500mg twice daily', instructions:'Discontinued due to patient preference', prescriber:'Dr. Michael Chen', startDate:'1/15/2026', endDate:'2/15/2026', refills:0, status:'DISCONTINUED', patientName:'' },
];

const FALLBACK_RECORDS = [
  { id: 901, title: 'Annual Physical Examination', tags: [{ label: 'Diagnosis', type: 'diagnosis' }, { label: 'standard', type: 'standard' }], desc: 'Patient presented for routine annual physical. All vital signs within normal limits.', treatment: 'No treatment required', provider: 'Dr. Sarah Johnson', date: '3/15/2026', recordId: 'MR001' },
  { id: 902, title: 'Hypertension Follow-up', tags: [{ label: 'Diagnosis', type: 'diagnosis' }, { label: 'confidential', type: 'confidential' }], desc: 'Blood pressure readings improved since last visit. Continue current medication regimen.', treatment: 'Medication review', provider: 'Dr. Michael Chen', date: '3/10/2026', recordId: 'MR002' },
  { id: 903, title: 'Consultation Notes', tags: [{ label: 'Note', type: 'note' }, { label: 'restricted', type: 'restricted' }], desc: 'Patient reported mild chest discomfort during exercise. EKG performed - results normal.', treatment: 'EKG and monitoring', provider: 'Dr. Sarah Johnson', date: '2/20/2026', recordId: 'MR003' },
];

export default function MedicalRecords() {
  const [activeTab, setActiveTab] = useState('ehr');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [filterLoading, setFilterLoading] = useState(false);
  const [labResults, setLabResults] = useState(INIT_LABS);
  const [prescriptions, setPrescriptions] = useState(INIT_RX);
  const [showLabModal, setShowLabModal] = useState(false);
  const [showRxModal, setShowRxModal] = useState(false);
  const [labForm, setLabForm] = useState({ patientId:'', test:'', orderedBy:'Dr. Sarah Johnson', date:todayISO(), status:'NORMAL', rows:[{...EMPTY_LAB_ROW}] });
  const [rxForm, setRxForm] = useState({ patientId:'', medication:'', dosage:'', type:'Tablet', instructions:'', prescriber:'Dr. Sarah Johnson', startDate:todayISO(), endDate:threeMonthsISO(), refills:3, status:'ACTIVE' });
  const [labError, setLabError] = useState('');
  const [rxError, setRxError] = useState('');
  const { showToast } = useToastContext();

  function getTagsFromDiagnosis(diagnosis) {
    if (!diagnosis) return [{ label: 'Note', type: 'note' }];
    if (diagnosis.toLowerCase().includes('consultation'))
      return [{ label: 'Note', type: 'note' }, { label: 'restricted', type: 'restricted' }];
    if (diagnosis.toLowerCase().includes('follow-up'))
      return [{ label: 'Diagnosis', type: 'diagnosis' }, { label: 'confidential', type: 'confidential' }];
    return [{ label: 'Diagnosis', type: 'diagnosis' }, { label: 'standard', type: 'standard' }];
  }

  function mapRecord(r) {
    return {
      id: r.id,
      title: r.diagnosis,
      tags: getTagsFromDiagnosis(r.diagnosis),
      desc: r.notes,
      treatment: r.treatment,
      provider: r.providerName,
      date: r.recordDate,
      recordId: `MR${String(r.id).padStart(3, '0')}`,
      patientId: r.patientId,
    };
  }

  useEffect(() => {
    patientAPI.getAll()
      .then((res) => setPatients(res.data || []))
      .catch(() => setPatients([]));
  }, []);

  useEffect(() => {
    recordAPI.getAll()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setRecords(res.data.map(mapRecord));
        } else {
          setRecords(FALLBACK_RECORDS);
        }
      })
      .catch(() => setRecords(FALLBACK_RECORDS))
      .finally(() => setLoading(false));
  }, []);

  function handleRecordCreated(backendRecord) {
    const mapped = mapRecord(backendRecord);
    if (selectedPatientId === '' || String(mapped.patientId) === String(selectedPatientId)) {
      setRecords((prev) => [mapped, ...prev]);
    }
    showToast('Medical record added successfully', 'success');
  }

  async function handleDeleteRecord(recordId) {
    if (!confirm('Delete this medical record? This cannot be undone.')) return;
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
    try {
      await recordAPI.delete(recordId);
      showToast('Record deleted successfully', 'success');
    } catch {
      showToast('Failed to delete record', 'error');
      // Re-fetch to restore
      const res = await recordAPI.getAll();
      if (res.data) setRecords(res.data.map(mapRecord));
    }
  }

  async function handlePatientFilter(patientId) {
    setFilterLoading(true);
    setExpandedId(null);
    try {
      let res;
      if (patientId === '') {
        res = await recordAPI.getAll();
      } else {
        res = await recordAPI.getByPatientId(patientId);
      }
      setRecords((res.data || []).map(mapRecord));
    } catch {
      showToast('Failed to filter records', 'error');
    } finally {
      setFilterLoading(false);
    }
  }

  // ── Lab / Rx handlers ──
  function handleDeleteLab(id) {
    if (!confirm('Delete this lab result?')) return;
    setLabResults(prev => prev.filter(l => l.id !== id));
    showToast('Lab result deleted', 'success');
  }
  function handleDeleteRx(id) {
    if (!confirm('Delete this prescription?')) return;
    setPrescriptions(prev => prev.filter(r => r.id !== id));
    showToast('Prescription deleted', 'success');
  }
  function resetLabForm() { setLabForm({ patientId:'', test:'', orderedBy:'Dr. Sarah Johnson', date:todayISO(), status:'NORMAL', rows:[{...EMPTY_LAB_ROW}] }); setLabError(''); }
  function resetRxForm() { setRxForm({ patientId:'', medication:'', dosage:'', type:'Tablet', instructions:'', prescriber:'Dr. Sarah Johnson', startDate:todayISO(), endDate:threeMonthsISO(), refills:3, status:'ACTIVE' }); setRxError(''); }

  function submitLabResult() {
    if (!labForm.test.trim() || !labForm.orderedBy.trim() || !labForm.date) { setLabError('Test name, ordered by, and date are required.'); return; }
    const validRows = labForm.rows.filter(r => r.name.trim() && r.result.trim());
    if (validRows.length === 0) { setLabError('At least one result row with test name and result is required.'); return; }
    const pName = labForm.patientId ? (patients.find(p => String(p.id) === String(labForm.patientId))?.name || '') : '';
    const newLab = { id: Date.now(), test: labForm.test.trim(), doctor: labForm.orderedBy.trim(), date: fmtDate(labForm.date), status: labForm.status, patientName: pName, rows: validRows };
    setLabResults(prev => [newLab, ...prev]);
    showToast('Lab result added successfully', 'success');
    resetLabForm(); setShowLabModal(false);
  }

  function submitPrescription() {
    if (!rxForm.medication.trim() || !rxForm.dosage.trim() || !rxForm.prescriber.trim() || !rxForm.startDate || !rxForm.endDate) { setRxError('Medication, dosage, prescriber, and dates are required.'); return; }
    const pName = rxForm.patientId ? (patients.find(p => String(p.id) === String(rxForm.patientId))?.name || '') : '';
    const newRx = { id: Date.now(), medication: rxForm.medication.trim(), type: rxForm.type, dosage: rxForm.dosage.trim(), instructions: rxForm.instructions.trim(), prescriber: rxForm.prescriber.trim(), startDate: fmtDate(rxForm.startDate), endDate: fmtDate(rxForm.endDate), refills: parseInt(rxForm.refills,10)||0, status: rxForm.status, patientName: pName };
    setPrescriptions(prev => [newRx, ...prev]);
    showToast('Prescription added successfully', 'success');
    resetRxForm(); setShowRxModal(false);
  }

  function updateLabRow(idx, field, value) {
    setLabForm(prev => ({ ...prev, rows: prev.rows.map((r,i) => i === idx ? {...r, [field]: value} : r) }));
  }
  function addLabRow() { if (labForm.rows.length < 10) setLabForm(prev => ({ ...prev, rows: [...prev.rows, {...EMPTY_LAB_ROW}] })); }
  function removeLabRow(idx) { if (labForm.rows.length > 1) setLabForm(prev => ({ ...prev, rows: prev.rows.filter((_,i) => i !== idx) })); }

  const FLAG_LABEL = { normal: 'Normal', high: 'HIGH ⚠', critical: 'CRITICAL ⚠' };

  // ── Lab Results Tab ──
  function renderLabResults() {
    return (
      <div className="lab-results-list">
        {labResults.map((lab) => (
          <div key={lab.id} className="lab-card">
            <div className="lab-card-header">
              <div>
                <div className="lab-card-title">{lab.test}</div>
                <div className="lab-card-meta">{lab.patientName ? `Patient: ${lab.patientName} • ` : ''}Ordered by {lab.doctor} • {lab.date}</div>
              </div>
              <div className="lab-card-status">
                <span className={`badge ${STATUS_CLS[lab.status]}`}>{lab.status}</span>
                <button className="btn-delete-sm" onClick={() => handleDeleteLab(lab.id)} title="Delete lab result"><Trash2 size={13} /></button>
              </div>
            </div>
            <table className="lab-results-table">
              <thead><tr><th>Test</th><th>Result</th><th>Reference</th><th>Status</th></tr></thead>
              <tbody>
                {lab.rows.map((row, j) => (
                  <tr key={j}>
                    <td>{row.name}</td>
                    <td className={row.flag !== 'normal' ? 'lab-value-high' : ''}>{row.result}</td>
                    <td>{row.reference}</td>
                    <td className={row.flag === 'critical' ? 'lab-value-critical' : row.flag === 'high' ? 'lab-value-high' : 'lab-value-normal'}>{FLAG_LABEL[row.flag]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    );
  }

  // ── Prescriptions Tab ──
  function renderPrescriptions() {
    const activeRx = prescriptions.filter(r => r.status === 'ACTIVE').length;
    const completedRx = prescriptions.filter(r => r.status === 'COMPLETED').length;
    const discontinuedRx = prescriptions.filter(r => r.status === 'DISCONTINUED').length;
    return (
      <div>
        <div className="rx-summary-row">
          <div className="rx-stat-card"><span className="rx-stat-label">Active</span><span className="rx-stat-value" style={{ color: 'var(--success)' }}>{activeRx}</span></div>
          <div className="rx-stat-card"><span className="rx-stat-label">Completed</span><span className="rx-stat-value">{completedRx}</span></div>
          <div className="rx-stat-card"><span className="rx-stat-label">Discontinued</span><span className="rx-stat-value" style={{ color: 'var(--danger)' }}>{discontinuedRx}</span></div>
        </div>
        <div className="rx-list">
          {prescriptions.map((rx) => (
            <div key={rx.id} className="rx-card">
              <div>
                <div className="rx-med-name">{rx.medication}<span className="rx-type-pill">{rx.type}</span></div>
                <div className="rx-dosage">{rx.dosage}</div>
                <div className="rx-instructions">{rx.instructions}</div>
                <div className="rx-meta-row">
                  {rx.patientName && <span className="rx-meta-item"><span>Patient:</span><span>{rx.patientName}</span></span>}
                  <span className="rx-meta-item"><span>Prescriber:</span><span>{rx.prescriber}</span></span>
                  <span className="rx-meta-item"><span>Start:</span><span>{rx.startDate}</span></span>
                  <span className="rx-meta-item"><span>End:</span><span>{rx.endDate}</span></span>
                </div>
              </div>
              <div className="rx-status-col">
                <span className={`badge ${RX_STATUS_CLS[rx.status]}`}>{rx.status}</span>
                <span className="rx-refills">{rx.refills} refill{rx.refills !== 1 ? 's' : ''}</span>
                <button className="btn-delete-sm" onClick={() => handleDeleteRx(rx.id)} title="Delete prescription"><Trash2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── EHR Tab ──
  function renderEHR() {
    return (
      <>
        {activeTab === 'ehr' && (
          <div className="records-filter-bar">
            <div className="records-filter-left">
              <Users size={15} />
              <span>Filter by Patient:</span>
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  setSelectedPatientId(e.target.value);
                  handlePatientFilter(e.target.value);
                }}
                className="records-patient-select"
              >
                <option value="">All Patients</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    P{String(p.id).padStart(3, '0')} — {p.name}
                  </option>
                ))}
              </select>
              {filterLoading && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading...</span>}
            </div>
            <span className="records-count">{records.length} record{records.length !== 1 ? 's' : ''}</span>
          </div>
        )}

        {loading || filterLoading ? (
          <div>
            {[1, 2, 3].map((i) => <div key={i} className="loading-skeleton" style={{ height: 140, marginBottom: 16 }}></div>)}
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No Medical Records"
            description="No records found. Add a record to get started."
            action={{ label: 'Add Record', onClick: () => setShowAddModal(true) }}
          />
        ) : (
          records.map((r) => (
            <div key={r.id} className="record-card">
              <div className="record-top">
                <div className="record-title-row">
                  <div className="record-icon"><FileText size={20} /></div>
                  <div>
                    <div className="record-title">{r.title}</div>
                    <div className="record-tags">
                      {r.tags.map((t, j) => (
                        <span key={j} className={`tag ${t.type}`}>{t.label}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="record-actions">
                  <button onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}>
                    <Eye size={16} /> {expandedId === r.id ? 'Collapse' : 'View'}
                  </button>
                  <button><Download size={16} /> Export</button>
                  <button onClick={() => handleDeleteRecord(r.id)} style={{ color: 'var(--danger)' }}>
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </div>
              <div className="record-desc">{r.desc}</div>
              <div className="record-meta">
                <span>Provider: {r.provider}</span>
                <span>Date: {r.date}</span>
                <span>Record ID: {r.recordId}</span>
              </div>

              {expandedId === r.id && (
                <div className="record-expanded">
                  <div className="record-expanded-grid">
                    <div className="record-expanded-section">
                      <h4>Diagnosis</h4>
                      <p>{r.title}</p>
                    </div>
                    <div className="record-expanded-section">
                      <h4>Treatment</h4>
                      <p>{r.treatment || 'See notes below'}</p>
                    </div>
                    <div className="record-expanded-section full-span">
                      <h4>Clinical Notes</h4>
                      <p>{r.desc}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Medical Records</h1>
          <p>Electronic Health Records, lab results, and prescriptions</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-action" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Add Record
          </button>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'ehr' ? 'active' : ''}`} onClick={() => setActiveTab('ehr')}>
          <FileText size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Health Records
        </button>
        <button className={`tab ${activeTab === 'lab' ? 'active' : ''}`} onClick={() => setActiveTab('lab')}>
          <FlaskConical size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Lab Results
        </button>
        <button className={`tab ${activeTab === 'rx' ? 'active' : ''}`} onClick={() => setActiveTab('rx')}>
          <Pill size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Prescriptions
        </button>
      </div>

      {activeTab === 'ehr' && renderEHR()}

      {activeTab === 'lab' && (
        <>
          <div className="tab-actions-row">
            <span className="tab-record-count">{labResults.length} test{labResults.length !== 1 ? 's' : ''}</span>
            <button className="btn-action" onClick={() => setShowLabModal(true)}><Plus size={15} /> New Lab Result</button>
          </div>
          {renderLabResults()}
        </>
      )}

      {activeTab === 'rx' && (
        <>
          <div className="tab-actions-row">
            <span className="tab-record-count">{prescriptions.length} prescription{prescriptions.length !== 1 ? 's' : ''}</span>
            <button className="btn-action" onClick={() => setShowRxModal(true)}><Plus size={15} /> New Prescription</button>
          </div>
          {renderPrescriptions()}
        </>
      )}

      <AddRecordModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onCreated={handleRecordCreated} />

      {/* ── Inline Lab Result Modal ── */}
      {showLabModal && (
        <div className="modal-overlay" onClick={() => { resetLabForm(); setShowLabModal(false); }}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Lab Result</h2>
              <button className="modal-close" onClick={() => { resetLabForm(); setShowLabModal(false); }}><X size={20} /></button>
            </div>
            {labError && <div className="modal-error">{labError}</div>}
            <div className="modal-form-grid">
              <div className="form-group full-width">
                <label>Patient</label>
                <select value={labForm.patientId} onChange={e => setLabForm({...labForm, patientId: e.target.value})}>
                  <option value="">Select patient (optional)...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>P{String(p.id).padStart(3,'0')} — {p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Test Name *</label>
                <input value={labForm.test} onChange={e => setLabForm({...labForm, test: e.target.value})} placeholder="e.g. Complete Blood Count (CBC)" />
              </div>
              <div className="form-group">
                <label>Ordered By *</label>
                <input value={labForm.orderedBy} onChange={e => setLabForm({...labForm, orderedBy: e.target.value})} placeholder="e.g. Dr. Sarah Johnson" />
              </div>
              <div className="form-group">
                <label>Test Date *</label>
                <input type="date" value={labForm.date} onChange={e => setLabForm({...labForm, date: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Overall Status</label>
                <select value={labForm.status} onChange={e => setLabForm({...labForm, status: e.target.value})}>
                  <option value="NORMAL">NORMAL</option>
                  <option value="ATTENTION">ATTENTION</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Test Result Rows</label>
                <div className="lab-row-headers"><span>Test Name</span><span>Result</span><span>Reference</span><span>Flag</span><span></span></div>
                {labForm.rows.map((row, idx) => (
                  <div key={idx} className="lab-row-grid">
                    <input value={row.name} onChange={e => updateLabRow(idx, 'name', e.target.value)} placeholder="e.g. WBC" />
                    <input value={row.result} onChange={e => updateLabRow(idx, 'result', e.target.value)} placeholder="e.g. 7.2" />
                    <input value={row.reference} onChange={e => updateLabRow(idx, 'reference', e.target.value)} placeholder="e.g. 4.5-11.0 K/uL" />
                    <select value={row.flag} onChange={e => updateLabRow(idx, 'flag', e.target.value)}>
                      <option value="normal">Normal</option><option value="high">High</option><option value="critical">Critical</option>
                    </select>
                    <button className="btn-delete-sm" onClick={() => removeLabRow(idx)} disabled={labForm.rows.length <= 1} style={{width:24,height:24}}><X size={12} /></button>
                  </div>
                ))}
                {labForm.rows.length < 10 && <button className="add-row-btn" type="button" onClick={addLabRow}><Plus size={13} /> Add Row</button>}
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-outline" onClick={() => { resetLabForm(); setShowLabModal(false); }}>Cancel</button>
              <button className="btn-action" onClick={submitLabResult}>Add Lab Result</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Inline Prescription Modal ── */}
      {showRxModal && (
        <div className="modal-overlay" onClick={() => { resetRxForm(); setShowRxModal(false); }}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Prescription</h2>
              <button className="modal-close" onClick={() => { resetRxForm(); setShowRxModal(false); }}><X size={20} /></button>
            </div>
            {rxError && <div className="modal-error">{rxError}</div>}
            <div className="modal-form-grid">
              <div className="form-group full-width">
                <label>Patient</label>
                <select value={rxForm.patientId} onChange={e => setRxForm({...rxForm, patientId: e.target.value})}>
                  <option value="">Select patient (optional)...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>P{String(p.id).padStart(3,'0')} — {p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Medication Name *</label>
                <input value={rxForm.medication} onChange={e => setRxForm({...rxForm, medication: e.target.value})} placeholder="e.g. Lisinopril" />
              </div>
              <div className="form-group">
                <label>Dosage & Strength *</label>
                <input value={rxForm.dosage} onChange={e => setRxForm({...rxForm, dosage: e.target.value})} placeholder="e.g. 10mg once daily" />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={rxForm.type} onChange={e => setRxForm({...rxForm, type: e.target.value})}>
                  {RX_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Prescriber *</label>
                <input value={rxForm.prescriber} onChange={e => setRxForm({...rxForm, prescriber: e.target.value})} placeholder="e.g. Dr. Sarah Johnson" />
              </div>
              <div className="form-group full-width">
                <label>Instructions</label>
                <textarea value={rxForm.instructions} onChange={e => setRxForm({...rxForm, instructions: e.target.value})} placeholder="Special instructions for the patient..." rows={3} />
              </div>
              <div className="form-group">
                <label>Start Date *</label>
                <input type="date" value={rxForm.startDate} onChange={e => setRxForm({...rxForm, startDate: e.target.value})} />
              </div>
              <div className="form-group">
                <label>End Date *</label>
                <input type="date" value={rxForm.endDate} onChange={e => setRxForm({...rxForm, endDate: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Refills Remaining</label>
                <input type="number" min="0" max="12" value={rxForm.refills} onChange={e => setRxForm({...rxForm, refills: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={rxForm.status} onChange={e => setRxForm({...rxForm, status: e.target.value})}>
                  <option value="ACTIVE">ACTIVE</option><option value="COMPLETED">COMPLETED</option><option value="DISCONTINUED">DISCONTINUED</option>
                </select>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-outline" onClick={() => { resetRxForm(); setShowRxModal(false); }}>Cancel</button>
              <button className="btn-action" onClick={submitPrescription}>Add Prescription</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
