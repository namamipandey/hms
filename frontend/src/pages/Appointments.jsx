import { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronLeft, ChevronRight, Clock, CalendarDays, List, User, Trash2, Pencil, X, CheckCircle2 } from 'lucide-react';
import { appointmentAPI, patientAPI } from '../api';
import { useToastContext } from '../context/ToastContext';
import CreateAppointmentModal from '../components/CreateAppointmentModal';
import EmptyState from '../components/EmptyState';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Business hours for the schedule sidebar
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

// Status pipeline order
const STATUS_FLOW = ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const STATUS_LABELS = { SCHEDULED: 'Sched', CONFIRMED: 'Conf', IN_PROGRESS: 'In Prog', COMPLETED: 'Done', CANCELLED: 'Cancel' };

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${h12}:${m} ${ampm}`;
}

function toISODate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Status Pipeline sub-component ──
function StatusPipeline({ status, onStatusChange, updatingId }) {
  const currentIdx = STATUS_FLOW.indexOf(status);
  const isCancelled = status === 'CANCELLED';

  return (
    <div className="status-pipeline">
      {STATUS_FLOW.map((s, i) => {
        const isActive = s === status;
        const isCompleted = !isCancelled && currentIdx > i && i < 4; // passed through (not CANCELLED col)
        const isDimmed = !isActive && !isCompleted;
        const isCancelledActive = isActive && isCancelled;

        let cls = 'status-node-wrapper';
        if (isCancelledActive) cls += ' cancelled-active';
        else if (isActive) cls += ' active';
        else if (isCompleted) cls += ' completed';

        return (
          <div key={s} className="status-node" style={{ display: 'flex', alignItems: 'center' }}>
            {i > 0 && (
              <div className={`status-connector${isCompleted ? ' filled' : ''}`} />
            )}
            <div
              className={cls}
              title={s.replace('_', ' ')}
              onClick={() => {
                if (!isActive && !updatingId) onStatusChange(s);
              }}
              style={{ cursor: isActive ? 'default' : 'pointer' }}
            >
              <div className={`status-dot${isDimmed && !isActive ? ' dimmed-dot' : ''}`}
                style={isDimmed && !isActive ? { opacity: isCancelled ? 0.25 : 0.4, background: 'var(--surface-2)', borderColor: 'var(--border)' } : {}}
              />
              <span className="status-label" style={isDimmed && !isActive ? { color: isCancelled ? 'var(--text-disabled)' : 'var(--text-muted)' } : {}}>
                {STATUS_LABELS[s]}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Appointments() {
  const today = new Date();
  const [activeTab, setActiveTab] = useState('calendar');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1-indexed
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [monthAppointments, setMonthAppointments] = useState([]);
  const [daySchedule, setDaySchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [patients, setPatients] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const { showToast } = useToastContext();

  // Fetch all patients once on mount (for name resolution)
  useEffect(() => {
    patientAPI.getAll()
      .then((res) => setPatients(res.data || []))
      .catch(() => setPatients([]));

    // Check if we should auto-open the appointment modal (from Dashboard quick action)
    try {
      const shouldOpen = sessionStorage.getItem('openAppointmentModal');
      if (shouldOpen === 'true') {
        sessionStorage.removeItem('openAppointmentModal');
        setShowModal(true);
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, []);

  function getPatientName(patientId) {
    const patient = patients.find((p) => Number(p.id) === Number(patientId));
    return patient ? patient.name : `Patient #${patientId}`;
  }

  // Fetch appointments for the current month
  const fetchMonth = useCallback(() => {
    setLoading(true);
    appointmentAPI.getByMonth(year, month)
      .then((res) => setMonthAppointments(res.data || []))
      .catch(() => setMonthAppointments([]))
      .finally(() => setLoading(false));
  }, [year, month]);

  useEffect(() => { fetchMonth(); }, [fetchMonth]);

  // Build day schedule whenever selected day or month data changes
  useEffect(() => {
    const dateStr = toISODate(year, month, selectedDay);
    const dayApts = monthAppointments.filter((a) => a.appointmentDate === dateStr);

    const schedule = HOURS.map((hour) => {
      const match = dayApts.find((a) => {
        const aptHour = a.appointmentTime ? a.appointmentTime.substring(0, 5) : '';
        return aptHour === hour;
      });
      if (match) {
        return {
          time: hour,
          available: false,
          aptId: match.id,
          name: getPatientName(match.patientId),
          doctor: match.doctorName,
          status: match.status,
          type: match.appointmentType,
        };
      }
      return { time: hour, available: true };
    });
    setDaySchedule(schedule);
  }, [selectedDay, monthAppointments, year, month, patients]);

  // Count appointments per day for dots on calendar
  const aptCountByDay = {};
  monthAppointments.forEach((a) => {
    const day = parseInt(a.appointmentDate.split('-')[2], 10);
    aptCountByDay[day] = (aptCountByDay[day] || 0) + 1;
  });

  // Calendar grid math
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const isToday = (d) =>
    d === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear();

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(year - 1); }
    else setMonth(month - 1);
    setSelectedDay(1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(year + 1); }
    else setMonth(month + 1);
    setSelectedDay(1);
  }

  const selectedDate = new Date(year, month - 1, selectedDay);
  const selectedDateStr = selectedDate.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  const selectedDateISO = toISODate(year, month, selectedDay);

  // Called after successful appointment creation — refreshes calendar
  function handleAppointmentCreated(newApt) {
    fetchMonth();
    showToast('Appointment scheduled successfully', 'success');
  }

  async function handleCancelAppointment(appointmentId) {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await appointmentAPI.delete(appointmentId);
      fetchMonth();
      showToast('Appointment cancelled successfully', 'success');
    } catch {
      showToast('Failed to cancel appointment', 'error');
    }
  }

  async function handleUpdateStatus(id, newStatus) {
    try {
      await appointmentAPI.update(id, { status: newStatus });
      fetchMonth();
      setEditingId(null);
      showToast('Appointment status updated', 'success');
    } catch {
      showToast('Failed to update appointment', 'error');
    }
  }

  // Optimistic pipeline status change — updates local state immediately
  async function handlePipelineStatus(id, newStatus) {
    setUpdatingId(id);
    // Optimistic update
    setMonthAppointments((prev) =>
      prev.map((a) => a.id === id ? { ...a, status: newStatus } : a)
    );
    try {
      await appointmentAPI.update(id, { status: newStatus });
      showToast(`Appointment status updated to ${newStatus.replace('_', ' ')}`, 'success');
    } catch {
      // Revert on failure
      fetchMonth();
      showToast('Failed to update appointment status', 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  // Get next status and button label for advance action
  function getAdvanceInfo(status) {
    switch (status) {
      case 'SCHEDULED':   return { next: 'CONFIRMED',   label: 'Confirm' };
      case 'CONFIRMED':   return { next: 'IN_PROGRESS', label: 'Start' };
      case 'IN_PROGRESS': return { next: 'COMPLETED',   label: 'Complete' };
      default: return null;
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Appointment Scheduling</h1>
          <p>Manage calendar views, slot management, and booking</p>
        </div>
        <div className="page-header-actions">
          <button className="btn-action" onClick={() => setShowModal(true)}><Plus size={16} /> New Appointment</button>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'calendar' ? 'active' : ''}`} onClick={() => setActiveTab('calendar')}>
          <CalendarDays size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Calendar View
        </button>
        <button className={`tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>
          <List size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />List View
        </button>
      </div>

      {activeTab === 'calendar' ? (
        <div className="appointments-layout">
          <div className="calendar-card">
            <div className="calendar-header">
              <h3>{MONTH_NAMES[month - 1]} {year}</h3>
              <div className="calendar-nav">
                <button onClick={prevMonth}><ChevronLeft size={16} /></button>
                <button onClick={nextMonth}><ChevronRight size={16} /></button>
              </div>
            </div>

            {loading ? (
              <div className="loading-skeleton" style={{ height: 300 }}></div>
            ) : (
              <div className="calendar-grid">
                {DAYS.map((d) => (
                  <div key={d} className="calendar-day-header">{d}</div>
                ))}
                {calendarCells.map((d, i) => (
                  <div
                    key={i}
                    onClick={() => d && setSelectedDay(d)}
                    className={[
                      'calendar-day',
                      d === null ? 'other-month' : '',
                      isToday(d) ? 'today' : '',
                      d === selectedDay ? 'today' : '',
                      aptCountByDay[d] ? 'has-apt' : '',
                    ].join(' ')}
                  >
                    {d || ''}
                    {aptCountByDay[d] && (
                      <span className="apt-count">{aptCountByDay[d]} apt{aptCountByDay[d] > 1 ? 's' : ''}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="schedule-card">
            <h3>Day Schedule</h3>
            <div className="schedule-date">{selectedDateStr}</div>
            {daySchedule.map((s, i) => (
              <div key={i} className="schedule-slot">
                <div className="slot-time"><Clock size={14} />{s.time}</div>
                {s.available ? (
                  <div className="slot-content available">Available</div>
                ) : (
                  <div className="slot-content booked">
                    <div className="slot-name">{s.name}</div>
                    <div className="slot-doctor">{s.doctor}</div>
                    <span className={`badge ${s.status.toLowerCase()}`}>{s.status}</span>
                    <div className="appt-item-actions">
                      <button className="btn-delete-sm" onClick={() => handleCancelAppointment(s.aptId)} title="Cancel appointment" style={{ width: 24, height: 24 }}>
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* List View — Card layout with status pipeline */
        <div>
          <div className="card-header" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px 18px', marginBottom: 12 }}>
            <h3>All Appointments — {MONTH_NAMES[month - 1]} {year}</h3>
          </div>
          {loading ? (
            <div className="loading-skeleton" style={{ height: 200 }}></div>
          ) : monthAppointments.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No Appointments This Month"
              description="There are no appointments scheduled for this period. Click the button above to schedule one."
              action={{ label: 'New Appointment', onClick: () => setShowModal(true) }}
            />
          ) : (
            monthAppointments.map((a) => {
              const advanceInfo = getAdvanceInfo(a.status);
              const isCancelled = a.status === 'CANCELLED';
              const isCompleted = a.status === 'COMPLETED';
              const isUpdating = updatingId === a.id;

              return (
                <div key={a.id} className="appt-list-card">
                  {/* Top row */}
                  <div className="appt-list-top">
                    <div className="appt-list-left">
                      <div className="appt-avatar"><User size={20} /></div>
                      <div>
                        <div className="appt-info"><span className="name">{getPatientName(a.patientId)}</span></div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>with {a.doctorName}</div>
                      </div>
                    </div>
                    <div className="appt-list-right">
                      <div className="appt-list-time">{formatTime(a.appointmentTime)}</div>
                      <div className="appt-list-date">{formatDate(a.appointmentDate)}</div>
                    </div>
                  </div>

                  {/* Tags row */}
                  <div className="appt-list-tags">
                    <span className="badge scheduled">{a.appointmentType || 'General'}</span>
                    <span className={`badge ${a.status.toLowerCase().replace('_', '-')}`}>{a.status.replace('_', ' ')}</span>
                  </div>

                  {/* Pipeline + actions row */}
                  <div className="appt-status-row">
                    <StatusPipeline
                      status={a.status}
                      onStatusChange={(newStatus) => handlePipelineStatus(a.id, newStatus)}
                      updatingId={isUpdating}
                    />
                    <div className="appt-advance-actions">
                      {isCompleted && (
                        <span className="completed-label"><CheckCircle2 size={13} /> Completed</span>
                      )}
                      {isCancelled && (
                        <button
                          className="btn-restore-apt"
                          disabled={isUpdating}
                          onClick={() => handlePipelineStatus(a.id, 'SCHEDULED')}
                        >
                          Restore
                        </button>
                      )}
                      {advanceInfo && (
                        <button
                          className="btn-advance"
                          disabled={isUpdating}
                          onClick={() => handlePipelineStatus(a.id, advanceInfo.next)}
                        >
                          {isUpdating ? '...' : advanceInfo.label}
                        </button>
                      )}
                      {!isCompleted && !isCancelled && (
                        <button
                          className="btn-cancel-apt"
                          disabled={isUpdating}
                          onClick={() => {
                            if (confirm('Cancel this appointment?')) {
                              handlePipelineStatus(a.id, 'CANCELLED');
                            }
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <CreateAppointmentModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={handleAppointmentCreated}
        defaultDate={selectedDateISO}
      />
    </div>
  );
}
