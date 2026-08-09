import { useState, useEffect, useMemo } from 'react';
import { DollarSign, CreditCard, Clock, AlertTriangle, Eye, Download, Send, Plus, Trash2, Shield, Search, SlidersHorizontal, ChevronDown, Printer, Loader2 } from 'lucide-react';
import { billingAPI } from '../api';
import { useToastContext } from '../context/ToastContext';
import CreateInvoiceModal from '../components/CreateInvoiceModal';
import EmptyState from '../components/EmptyState';

const fallbackInvoices = [
  {
    numericId: 0, id: 'INV-2026-001', patient: 'John Smith', status: 'paid',
    items: [
      { description: 'General Consultation', code: 'CON-001', quantity: 1, price: 150, total: 150 },
      { description: 'Blood Panel Test', code: 'LAB-012', quantity: 1, price: 250, total: 250 },
      { description: 'X-Ray (Chest)', code: 'RAD-003', quantity: 1, price: 300, total: 300 },
    ],
    totalAmount: 700, insuranceCoverage: 490, patientResponsibility: 210,
  },
  {
    numericId: 0, id: 'INV-2026-002', patient: 'Emily Johnson', status: 'pending',
    items: [
      { description: 'Follow-up Visit', code: 'CON-002', quantity: 1, price: 100, total: 100 },
      { description: 'Prescription Medication', code: 'RX-045', quantity: 3, price: 45, total: 135 },
    ],
    totalAmount: 235, insuranceCoverage: 164.50, patientResponsibility: 70.50,
  },
  {
    numericId: 0, id: 'INV-2026-003', patient: 'Michael Williams', status: 'overdue',
    items: [
      { description: 'Emergency Room Visit', code: 'ER-001', quantity: 1, price: 800, total: 800 },
      { description: 'CT Scan', code: 'RAD-010', quantity: 1, price: 1200, total: 1200 },
      { description: 'IV Administration', code: 'NUR-005', quantity: 2, price: 75, total: 150 },
    ],
    totalAmount: 2150, insuranceCoverage: 1505, patientResponsibility: 645,
  },
];

function mapInvoice(inv) {
  return {
    numericId: inv.id,
    id: inv.invoiceNumber || `INV-${inv.id}`,
    patient: inv.patientName,
    status: (inv.status || 'pending').toLowerCase(),
    items: inv.items || [],
    totalAmount: inv.totalAmount,
    insuranceCoverage: inv.insuranceCoverage,
    patientResponsibility: inv.patientResponsibility,
  };
}

const demoClaims = [
  { id: 'CLM-2026-001', patient: 'John Smith', provider: 'Blue Cross Blue Shield', amount: 490, status: 'approved' },
  { id: 'CLM-2026-002', patient: 'Emily Johnson', provider: 'Aetna Health', amount: 164.50, status: 'pending' },
  { id: 'CLM-2026-003', patient: 'Michael Williams', provider: 'United Healthcare', amount: 1505, status: 'submitted' },
];

const demoTransactions = [
  { date: '04/28/2026', patient: 'John Smith', amount: '$700.00', method: 'Credit Card', status: 'paid' },
  { date: '04/27/2026', patient: 'Emily Johnson', amount: '$235.00', method: 'Insurance', status: 'pending' },
  { date: '04/25/2026', patient: 'Michael Williams', amount: '$2,150.00', method: 'Insurance', status: 'overdue' },
];

// ── Print/PDF helper ──
function openPrintInvoice(inv) {
  const itemsHTML = inv.items.map(item =>
    `<tr><td>${item.description}</td><td style="text-align:center">${item.quantity}</td><td style="text-align:right">$${item.price.toFixed(2)}</td><td style="text-align:right">$${item.total.toFixed(2)}</td></tr>`
  ).join('');

  const html = `<!DOCTYPE html><html><head><title>${inv.id} - Invoice</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',Arial,sans-serif;color:#222;padding:40px;max-width:800px;margin:auto}
.header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #111;padding-bottom:20px;margin-bottom:24px}
.clinic-name{font-size:22px;font-weight:700;letter-spacing:-0.5px}
.clinic-sub{font-size:12px;color:#666;margin-top:4px}
.inv-meta{text-align:right;font-size:13px;color:#444}
.inv-meta strong{display:block;font-size:16px;color:#111;margin-bottom:4px}
.section{margin-bottom:20px}
.section-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:8px;border-bottom:1px solid #ddd;padding-bottom:4px}
.patient-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;font-size:13px}
.patient-grid span:nth-child(odd){color:#888;font-weight:600}
table{width:100%;border-collapse:collapse;margin-bottom:20px}
th{text-align:left;padding:10px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;background:#f5f5f5;border-bottom:2px solid #ddd}
td{padding:10px 12px;font-size:13px;border-bottom:1px solid #eee}
.totals{margin-left:auto;width:280px}
.totals .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-bottom:1px solid #eee}
.totals .row.bold{font-weight:700;font-size:15px;border-bottom:none;border-top:2px solid #111;padding-top:10px;margin-top:4px}
.totals .row.green{color:#16a34a}
.status-badge{display:inline-block;padding:3px 12px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px}
.status-paid{background:#dcfce7;color:#16a34a}.status-pending{background:#fef9c3;color:#b45309}.status-overdue{background:#fee2e2;color:#dc2626}
.footer{margin-top:30px;padding-top:16px;border-top:1px solid #ddd;font-size:11px;color:#999;text-align:center}
@media print{body{padding:20px}button,.no-print{display:none!important}}
</style></head><body>
<div class="header">
  <div><div class="clinic-name">HealthCare Medical Center</div><div class="clinic-sub">123 Medical Drive, Suite 100 • (555) 123-4567</div></div>
  <div class="inv-meta"><strong>${inv.id}</strong>Status: <span class="status-badge status-${inv.status}">${inv.status.toUpperCase()}</span><br/>Date: ${new Date().toLocaleDateString('en-US')}</div>
</div>
<div class="section"><div class="section-title">Patient Information</div>
  <div class="patient-grid"><span>Patient Name</span><span>${inv.patient}</span><span>Invoice No.</span><span>${inv.id}</span></div>
</div>
<div class="section"><div class="section-title">Itemized Services</div>
  <table><thead><tr><th>Description</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr></thead><tbody>${itemsHTML}</tbody></table>
</div>
<div class="totals">
  <div class="row"><span>Subtotal</span><span>$${inv.totalAmount.toFixed(2)}</span></div>
  <div class="row green"><span>Insurance Coverage</span><span>-$${inv.insuranceCoverage.toFixed(2)}</span></div>
  <div class="row bold"><span>Patient Responsibility</span><span>$${inv.patientResponsibility.toFixed(2)}</span></div>
</div>
<div class="footer">Thank you for choosing HealthCare Medical Center. Please remit payment within 30 days.</div>
<script>window.onload=function(){window.print()}<\/script>
</body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}

export default function Billing() {
  const [activeTab, setActiveTab] = useState('invoices');
  const [invoices, setInvoices] = useState(fallbackInvoices);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [expandedId, setExpandedId] = useState(null);       // Feature 1
  const [updatingId, setUpdatingId] = useState(null);        // Feature 2 – loading lock
  const [statusError, setStatusError] = useState(null);      // Feature 2 – inline error {id, msg}
  const [searchQuery, setSearchQuery] = useState('');        // Feature 3
  const [statusFilter, setStatusFilter] = useState('all');   // Feature 3
  const [sortBy, setSortBy] = useState('date-desc');         // Feature 3
  const { showToast } = useToastContext();

  // ── Summary cards computed from ALL invoices (not filtered) ──
  const summaryCards = useMemo(() => {
    const totalRev = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const paidCount = invoices.filter(i => i.status === 'paid').length;
    const pendingAmt = invoices.filter(i => i.status === 'pending').reduce((s, i) => s + i.totalAmount, 0);
    const overdueAmt = invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.totalAmount, 0);
    return [
      { label: 'Total Revenue', value: `$${totalRev.toLocaleString()}`, icon: DollarSign, color: 'blue' },
      { label: 'Paid Invoices', value: `${paidCount}`, icon: CreditCard, color: 'green' },
      { label: 'Pending', value: `$${pendingAmt.toLocaleString()}`, icon: Clock, color: 'orange' },
      { label: 'Overdue', value: `$${overdueAmt.toLocaleString()}`, icon: AlertTriangle, color: 'purple' },
    ];
  }, [invoices]);

  // ── Filtered + sorted invoices for display (Feature 3) ──
  const filteredInvoices = useMemo(() => {
    let list = [...invoices];
    // Status filter
    if (statusFilter !== 'all') list = list.filter(i => i.status === statusFilter);
    // Text search
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(i => i.patient.toLowerCase().includes(q) || i.id.toLowerCase().includes(q));
    }
    // Sort
    list.sort((a, b) => {
      switch (sortBy) {
        case 'date-asc': return (a.numericId || 0) - (b.numericId || 0);
        case 'amount-desc': return b.totalAmount - a.totalAmount;
        case 'amount-asc': return a.totalAmount - b.totalAmount;
        default: return (b.numericId || 0) - (a.numericId || 0); // date-desc
      }
    });
    return list;
  }, [invoices, statusFilter, searchQuery, sortBy]);

  useEffect(() => {
    billingAPI.getAll()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setInvoices(res.data.map(mapInvoice));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleInvoiceCreated(backendInvoice) {
    setInvoices((prev) => [...prev, mapInvoice(backendInvoice)]);
    showToast('Invoice created successfully', 'success');
  }

  async function handleDeleteInvoice(numericId) {
    if (!confirm('Delete this invoice?')) return;
    try {
      await billingAPI.delete(numericId);
      setInvoices((prev) => prev.filter((inv) => inv.numericId !== numericId));
      showToast('Invoice deleted successfully', 'success');
    } catch {
      showToast('Failed to delete invoice', 'error');
    }
  }

  // ── Feature 2: Inline status change with optimistic update ──
  async function handleStatusChange(inv, newStatus) {
    if (inv.status === newStatus || updatingId) return;
    const prevStatus = inv.status;
    setUpdatingId(inv.numericId || inv.id);
    setStatusError(null);
    // Optimistic local update
    setInvoices(prev => prev.map(i =>
      (i.numericId === inv.numericId && i.id === inv.id) ? { ...i, status: newStatus } : i
    ));
    try {
      if (inv.numericId > 0) {
        await billingAPI.update(inv.numericId, { status: newStatus.toUpperCase() });
      }
      showToast(`Invoice ${inv.id} marked as ${newStatus}`, 'success');
    } catch {
      // Revert on failure
      setInvoices(prev => prev.map(i =>
        (i.numericId === inv.numericId && i.id === inv.id) ? { ...i, status: prevStatus } : i
      ));
      setStatusError({ id: inv.id, msg: 'Failed to update status' });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Billing & Invoices</h1>
          <p>Manage invoices, payments, and insurance claims</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-action" onClick={() => setShowModal(true)}><Plus size={16} /> New Invoice</button>
        </div>
      </div>

      <div className="metrics-grid">
        {summaryCards.map((c, i) => (
          <div key={i} className="metric-card">
            <div>
              <div className="metric-label">{c.label}</div>
              <div className="metric-value">{c.value}</div>
            </div>
            <div className={`metric-icon ${c.color}`}><c.icon /></div>
          </div>
        ))}
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'invoices' ? 'active' : ''}`} onClick={() => setActiveTab('invoices')}>Invoices</button>
        <button className={`tab ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => setActiveTab('payments')}>Payment Processing</button>
        <button className={`tab ${activeTab === 'claims' ? 'active' : ''}`} onClick={() => setActiveTab('claims')}>Insurance Claims</button>
      </div>

      {activeTab === 'invoices' && (
        <>
          {/* ── Feature 3: Filter bar ── */}
          <div className="billing-filter-bar">
            <div className="billing-filter-left">
              <div className="billing-search-wrap">
                <Search size={14} className="billing-search-icon" />
                <input
                  type="text"
                  placeholder="Search by patient or invoice..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="billing-search-input"
                />
              </div>
              <div className="billing-status-tabs">
                {['all', 'paid', 'pending', 'overdue'].map(s => (
                  <button key={s} className={`billing-status-tab${statusFilter === s ? ' active' : ''}`} onClick={() => setStatusFilter(s)}>
                    {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="billing-sort-wrap">
              <SlidersHorizontal size={13} />
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="billing-sort-select">
                <option value="date-desc">Date (Newest)</option>
                <option value="date-asc">Date (Oldest)</option>
                <option value="amount-desc">Amount (High→Low)</option>
                <option value="amount-asc">Amount (Low→High)</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div>
              {[1,2,3].map(i => <div key={i} className="loading-skeleton" style={{height: 200, marginBottom: 16}}></div>)}
            </div>
          ) : filteredInvoices.length === 0 ? (
            invoices.length === 0 ? (
              <EmptyState
                icon={DollarSign}
                title="No Invoices Found"
                description="No invoices have been created yet. Create your first invoice to get started."
                action={{ label: 'New Invoice', onClick: () => setShowModal(true) }}
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No Matching Invoices"
                description="No invoices match your current search or filter. Try adjusting your criteria."
                action={{ label: 'Clear Filters', onClick: () => { setSearchQuery(''); setStatusFilter('all'); } }}
              />
            )
          ) : (
            filteredInvoices.map((inv) => {
              const isExpanded = expandedId === inv.id;
              const isUpdating = updatingId === (inv.numericId || inv.id);
              const errObj = statusError && statusError.id === inv.id ? statusError : null;
              const canChangeStatus = inv.status !== 'paid';

              return (
                <div key={inv.id} className={`invoice-card${isExpanded ? ' expanded' : ''}`}>
                  <div className="invoice-header">
                    <div className="invoice-header-left">
                      <span className="invoice-id">{inv.id}</span>
                      <span className="invoice-patient">{inv.patient}</span>
                      {/* Feature 2: Inline status selector */}
                      {canChangeStatus ? (
                        <div className="billing-status-selector">
                          {isUpdating && <Loader2 size={13} className="billing-spinner" />}
                          <select
                            value={inv.status}
                            onChange={e => handleStatusChange(inv, e.target.value)}
                            disabled={isUpdating}
                            className={`billing-status-select status-${inv.status}`}
                          >
                            <option value="pending">Pending</option>
                            <option value="overdue">Overdue</option>
                            <option value="paid">Paid</option>
                          </select>
                        </div>
                      ) : (
                        <span className="badge paid">Paid</span>
                      )}
                    </div>
                  </div>

                  {errObj && <div className="billing-inline-error">{errObj.msg}</div>}

                  <table className="invoice-table">
                    <thead>
                      <tr><th>Description</th><th>Code</th><th>Qty</th><th>Price</th><th>Total</th></tr>
                    </thead>
                    <tbody>
                      {inv.items.map((item, j) => (
                        <tr key={j}>
                          <td>{item.description}</td>
                          <td>{item.code}</td>
                          <td>{item.quantity}</td>
                          <td>${item.price.toFixed(2)}</td>
                          <td>${item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="invoice-footer">
                    <div className="invoice-actions">
                      <button onClick={() => setExpandedId(isExpanded ? null : inv.id)}>
                        <Eye size={14} /> {isExpanded ? 'Collapse' : 'View'}
                      </button>
                      <button onClick={() => openPrintInvoice(inv)}>
                        <Printer size={14} /> Print / PDF
                      </button>
                      <button><Send size={14} /> Send</button>
                      {inv.numericId > 0 && (
                        <button onClick={() => handleDeleteInvoice(inv.numericId)} title="Delete invoice">
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                    <div className="invoice-summary">
                      <div className="row"><span>Total Amount</span><span>${inv.totalAmount.toFixed(2)}</span></div>
                      <div className="row green"><span>Insurance Coverage</span><span>-${inv.insuranceCoverage.toFixed(2)}</span></div>
                      <div className="row bold"><span>Patient Responsibility</span><span>${inv.patientResponsibility.toFixed(2)}</span></div>
                    </div>
                  </div>

                  {/* Feature 1: Expanded detail view */}
                  {isExpanded && (
                    <div className="inv-detail-expand">
                      <div className="inv-detail-header">
                        <div>
                          <div className="inv-detail-clinic">HealthCare Medical Center</div>
                          <div className="inv-detail-clinic-sub">123 Medical Drive, Suite 100 • (555) 123-4567</div>
                        </div>
                        <div className="inv-detail-meta">
                          <div className="inv-detail-invno">{inv.id}</div>
                          <div>Date: {new Date().toLocaleDateString('en-US')}</div>
                          <span className={`badge ${inv.status}`}>{inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}</span>
                        </div>
                      </div>

                      <div className="inv-detail-section">
                        <div className="inv-detail-section-title">Patient Information</div>
                        <div className="inv-detail-patient-grid">
                          <span>Patient Name</span><span>{inv.patient}</span>
                          <span>Invoice No.</span><span>{inv.id}</span>
                        </div>
                      </div>

                      <div className="inv-detail-section">
                        <div className="inv-detail-section-title">Itemized Services</div>
                        <table className="inv-detail-table">
                          <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
                          <tbody>
                            {inv.items.map((item, j) => (
                              <tr key={j}>
                                <td>{item.description}</td>
                                <td style={{textAlign:'center'}}>{item.quantity}</td>
                                <td style={{textAlign:'right'}}>${item.price.toFixed(2)}</td>
                                <td style={{textAlign:'right'}}>${item.total.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="inv-detail-totals">
                        <div className="inv-detail-total-row"><span>Subtotal</span><span>${inv.totalAmount.toFixed(2)}</span></div>
                        <div className="inv-detail-total-row green"><span>Insurance Coverage</span><span>-${inv.insuranceCoverage.toFixed(2)}</span></div>
                        <div className="inv-detail-total-row bold"><span>Patient Responsibility</span><span>${inv.patientResponsibility.toFixed(2)}</span></div>
                      </div>

                      <div className="inv-detail-payment-info">
                        <span>Payment Status: <strong className={inv.status === 'paid' ? 'text-success' : ''}>{inv.status.toUpperCase()}</strong></span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </>
      )}

      {activeTab === 'payments' && (
        <div>
          <div className="payment-methods-grid">
            <div className="payment-method-card">
              <div className="payment-method-icon"><CreditCard size={22} /></div>
              <h3>Card Payment</h3>
              <p>Process Visa, Mastercard, and other card payments</p>
              <button className="btn-action" onClick={() => showToast('Payment gateway integration coming soon', 'info')}>Process Payment</button>
            </div>
            <div className="payment-method-card">
              <div className="payment-method-icon"><Shield size={22} /></div>
              <h3>Insurance Direct</h3>
              <p>Submit directly to insurance provider for processing</p>
              <button className="btn-action" onClick={() => showToast('Insurance portal integration coming soon', 'info')}>Submit Claim</button>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>Recent Transactions</h3></div>
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {demoTransactions.map((t, i) => (
                  <tr key={i}>
                    <td>{t.date}</td>
                    <td>{t.patient}</td>
                    <td>{t.amount}</td>
                    <td>{t.method}</td>
                    <td><span className={`badge ${t.status}`}>{t.status.charAt(0).toUpperCase() + t.status.slice(1)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'claims' && (
        <div>
          <div className="claims-stats">
            <div className="metric-card">
              <div>
                <div className="metric-label">Submitted</div>
                <div className="metric-value">8</div>
              </div>
              <div className="metric-icon blue"><Send size={22} /></div>
            </div>
            <div className="metric-card">
              <div>
                <div className="metric-label">Approved</div>
                <div className="metric-value">5</div>
              </div>
              <div className="metric-icon green"><CreditCard size={22} /></div>
            </div>
            <div className="metric-card">
              <div>
                <div className="metric-label">Pending Review</div>
                <div className="metric-value">3</div>
              </div>
              <div className="metric-icon orange"><Clock size={22} /></div>
            </div>
          </div>

          {demoClaims.map((c, i) => (
            <div key={i} className="claims-list-item">
              <span className="claim-id">{c.id}</span>
              <span className="claim-patient">{c.patient}</span>
              <span className="claim-provider">{c.provider}</span>
              <span className="claim-amount">${c.amount.toFixed(2)}</span>
              <span className={`badge ${c.status}`}>{c.status.charAt(0).toUpperCase() + c.status.slice(1)}</span>
              <button className="btn-outline" style={{ fontSize: 12, padding: '5px 12px' }} onClick={() => showToast('Following up on claim...', 'info')}>Follow Up</button>
            </div>
          ))}
        </div>
      )}

      <CreateInvoiceModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={handleInvoiceCreated}
      />
    </div>
  );
}
