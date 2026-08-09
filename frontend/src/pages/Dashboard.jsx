import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, CalendarDays, FileText, DollarSign, TrendingUp, TrendingDown, UserPlus, Calendar, ClipboardList, CreditCard } from 'lucide-react';
import { patientAPI, appointmentAPI } from '../api';

const defaultAlerts = [
  { title: 'Lab results pending review for Patient ID: P002', source: 'Medical Records', type: 'danger' },
  { title: '3 invoices are overdue for payment', source: 'Billing', type: 'warning' },
  { title: 'System maintenance scheduled for tonight at 11 PM', source: 'System', type: 'info' },
];

const defaultAppointments = [
  { name: 'John Smith', doctor: 'with Dr. Sarah Johnson', time: '09:00 AM', type: 'Consultation', status: 'confirmed' },
  { name: 'Emily Johnson', doctor: 'with Dr. Michael Chen', time: '10:30 AM', type: 'Follow-up', status: 'in-progress' },
  { name: 'Michael Williams', doctor: 'with Dr. Sarah Johnson', time: '02:00 PM', type: 'Emergency', status: 'scheduled' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [totalPatients, setTotalPatients] = useState('—');
  const [totalAppointments, setTotalAppointments] = useState('—');
  const [appointments, setAppointments] = useState(defaultAppointments);

  let displayName = 'User';
  try {
    const raw = localStorage.getItem('hms_user');
    if (raw) {
      const user = JSON.parse(raw);
      displayName = user.displayName || 'User';
    }
  } catch {
    // graceful fallback
  }

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  useEffect(() => {
    patientAPI.getAll()
      .then((res) => {
        if (res.data) setTotalPatients(res.data.length.toLocaleString());
      })
      .catch(() => setTotalPatients('2,847'));

    appointmentAPI.getAll()
      .then((res) => {
        if (res.data) {
          setTotalAppointments(res.data.length.toString());
          if (res.data.length > 0) {
            setAppointments(res.data.slice(0, 5).map((a) => ({
              name: `Patient #${a.patientId}`,
              doctor: `with ${a.doctorName}`,
              time: a.appointmentDate || 'TBD',
              type: 'Appointment',
              status: 'confirmed',
            })));
          }
        }
      })
      .catch(() => setTotalAppointments('24'));
  }, []);

  const metrics = [
    { label: 'Total Patients', value: totalPatients, trend: '+12.5%', up: true, icon: Users, color: 'blue' },
    { label: "Today's Appointments", value: totalAppointments, trend: '+4.3%', up: true, icon: CalendarDays, color: 'green' },
    { label: 'Pending Records', value: '18', trend: '-2.1%', up: false, icon: FileText, color: 'purple' },
    { label: 'Revenue (Month)', value: '$124,500', trend: '+18.2%', up: true, icon: DollarSign, color: 'orange' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome back, {displayName}!</h1>
          <p>{todayStr} — Here's what's happening with your healthcare system today.</p>
        </div>
      </div>

      <div className="metrics-grid">
        {metrics.map((m, i) => (
          <div key={i} className="metric-card">
            <div>
              <div className="metric-label">{m.label}</div>
              <div className="metric-value">{m.value}</div>
              <div className={`metric-trend ${m.up ? 'up' : 'down'}`}>
                {m.up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {m.trend}
              </div>
            </div>
            <div className={`metric-icon ${m.color}`}>
              <m.icon />
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3>Today's Appointments</h3>
            <button onClick={() => navigate('/appointments')}>View All</button>
          </div>
          {appointments.map((a, i) => (
            <div key={i} className="appt-item">
              <div className="appt-avatar"><Users size={20} /></div>
              <div className="appt-info">
                <div className="name">{a.name}</div>
                <div className="doctor">{a.doctor}</div>
              </div>
              <div className="appt-time">
                <div className="time">{a.time}</div>
                <div className="type">{a.type}</div>
                <span className={`badge ${a.status}`}>
                  {a.status === 'in-progress' ? 'In Progress' : a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Alerts & Notifications</h3>
          </div>
          {defaultAlerts.map((a, i) => (
            <div key={i} className={`alert-item ${a.type}`}>
              <div className="alert-title">{a.title}</div>
              <div className="alert-source">{a.source}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="quick-actions-grid">
          <div className="quick-action-card" onClick={() => { sessionStorage.setItem('openPatientModal', 'true'); navigate('/patients'); }}><UserPlus /><br/><span>Add Patient</span></div>
          <div className="quick-action-card" onClick={() => { sessionStorage.setItem('openAppointmentModal', 'true'); navigate('/appointments'); }}><Calendar /><br/><span>Schedule Appointment</span></div>
          <div className="quick-action-card" onClick={() => navigate('/medical-records')}><ClipboardList /><br/><span>View Records</span></div>
          <div className="quick-action-card" onClick={() => navigate('/billing')}><CreditCard /><br/><span>Process Payment</span></div>
        </div>
      </div>
    </div>
  );
}
