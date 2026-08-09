import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Plus, User, Users, Phone, Mail, CalendarDays, Trash2, FileText, CreditCard, Pencil, ArrowLeft } from 'lucide-react';
import { patientAPI } from '../api';
import { useToastContext } from '../context/ToastContext';
import CreatePatientModal from '../components/CreatePatientModal';
import EditPatientModal from '../components/EditPatientModal';
import EmptyState from '../components/EmptyState';

const fallbackPatients = [
  { id: 1, name: 'John Smith', age: 41, gender: 'Male', pid: 'P001', phone: '(555) 123-4567', email: 'john.smith@email.com', dob: '3/15/1985', bloodType: 'O+' },
  { id: 2, name: 'Emily Johnson', age: 35, gender: 'Female', pid: 'P002', phone: '(555) 234-5678', email: 'emily.j@email.com', dob: '7/22/1990', bloodType: 'A-' },
  { id: 3, name: 'Michael Williams', age: 47, gender: 'Male', pid: 'P003', phone: '(555) 345-6789', email: 'mwilliams@email.com', dob: '11/30/1978', bloodType: 'B+' },
  { id: 4, name: 'Sarah Davis', age: 30, gender: 'Female', pid: 'P004', phone: '(555) 456-7890', email: 'sdavis@email.com', dob: '5/18/1995', bloodType: 'AB+' },
];

function formatDate(isoDate) {
  if (!isoDate) return 'N/A';
  const d = new Date(isoDate);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

function mapPatient(p) {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    gender: p.gender,
    pid: `P${String(p.id).padStart(3, '0')}`,
    phone: p.phone || 'N/A',
    email: p.email || 'N/A',
    dob: formatDate(p.dateOfBirth),
    bloodType: p.bloodType || 'N/A',
  };
}

export default function Patients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState(fallbackPatients);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({ gender: '', bloodType: '', ageMin: '', ageMax: '' });
  const [showEditModal, setShowEditModal] = useState(false);
  const { showToast } = useToastContext();

  useEffect(() => {
    patientAPI.getAll()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setPatients(res.data.map(mapPatient));
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        // Check if we should auto-open the create patient modal (from Dashboard quick action)
        try {
          const shouldOpen = sessionStorage.getItem('openPatientModal');
          if (shouldOpen === 'true') {
            sessionStorage.removeItem('openPatientModal');
            setShowModal(true);
          }
        } catch {
          // ignore sessionStorage errors
        }
      });
  }, []);

  // Optimistic create — adds to local state immediately after API success
  function handlePatientCreated(backendPatient) {
    setPatients((prev) => [...prev, mapPatient(backendPatient)]);
    showToast('Patient registered successfully', 'success');
  }

  // Optimistic delete — removes from local state immediately
  async function handleDelete(id) {
    if (!confirm('Are you sure you want to remove this patient?')) return;
    setPatients((prev) => prev.filter((p) => p.id !== id));
    try {
      await patientAPI.delete(id);
      showToast('Patient removed successfully', 'success');
    } catch {
      showToast('Failed to remove patient', 'error');
      // Re-fetch on failure to restore correct state
      const res = await patientAPI.getAll();
      if (res.data) setPatients(res.data.map(mapPatient));
    }
  }

  // Update patient in local state after successful edit
  function handlePatientUpdated(backendPatient) {
    const updated = mapPatient(backendPatient);
    setPatients((prev) => prev.map((p) => p.id === updated.id ? updated : p));
    setSelectedPatient(updated);
    showToast('Patient updated successfully', 'success');
  }

  const activeFiltersCount = Object.values(filters).filter(v => v !== '').length;

  const filtered = patients.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.pid.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());
    const matchesGender = filters.gender === '' || p.gender.toLowerCase() === filters.gender.toLowerCase();
    const matchesBloodType = filters.bloodType === '' || p.bloodType === filters.bloodType;
    const matchesAgeMin = filters.ageMin === '' || p.age >= parseInt(filters.ageMin, 10);
    const matchesAgeMax = filters.ageMax === '' || p.age <= parseInt(filters.ageMax, 10);
    return matchesSearch && matchesGender && matchesBloodType && matchesAgeMin && matchesAgeMax;
  });

  function clearFilters() {
    setFilters({ gender: '', bloodType: '', ageMin: '', ageMax: '' });
    setShowFilter(false);
  }

  // ── Profile Tab Content ──
  function renderProfile() {
    if (!selectedPatient) {
      return (
        <div className="no-selection-state">
          <User size={48} />
          <p>Select a patient from the list to view their profile</p>
          <button className="btn-outline" onClick={() => setActiveTab('list')}>
            <ArrowLeft size={14} /> Back to List
          </button>
        </div>
      );
    }

    const p = selectedPatient;
    return (
      <div>
        {/* Profile Header */}
        <div className="profile-header-card">
          <div className="profile-avatar-lg"><User size={32} /></div>
          <div>
            <div className="profile-name">{p.name}</div>
            <div className="profile-pid">{p.pid}</div>
            <div className="profile-meta">
              {p.gender} • {p.age} years old
              <span className="badge scheduled">{p.bloodType}</span>
            </div>
          </div>
          <div className="profile-header-actions">
            <button className="btn-outline" onClick={() => { setActiveTab('list'); }}>
              <ArrowLeft size={14} /> Back to List
            </button>
            <button className="btn-action" onClick={() => setShowEditModal(true)}>
              <Pencil size={14} /> Edit Patient
            </button>
          </div>
        </div>

        {/* Info Grid */}
        <div className="profile-info-grid">
          {/* Contact Information */}
          <div className="profile-info-card">
            <h4>Contact Information</h4>
            <div className="profile-info-row">
              <span className="profile-info-label">Phone</span>
              <span className="profile-info-value">{p.phone}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Email</span>
              <span className="profile-info-value">
                <a href={`mailto:${p.email}`}>{p.email}</a>
              </span>
            </div>
          </div>

          {/* Personal Details */}
          <div className="profile-info-card">
            <h4>Personal Details</h4>
            <div className="profile-info-row">
              <span className="profile-info-label">Date of Birth</span>
              <span className="profile-info-value">{p.dob}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Gender</span>
              <span className="profile-info-value">{p.gender}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Age</span>
              <span className="profile-info-value">{p.age} years</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Blood Type</span>
              <span className="profile-info-value">{p.bloodType}</span>
            </div>
          </div>

          {/* Medical Summary */}
          <div className="profile-info-card">
            <h4>Medical Summary</h4>
            <div className="profile-info-row">
              <span className="profile-info-label">Status</span>
              <span className="profile-info-value"><span className="badge confirmed">Active Patient</span></span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Last Visit</span>
              <span className="profile-info-value">See Medical Records</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-label">Total Records</span>
              <span className="profile-info-value">View in Records tab</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="profile-info-card">
            <h4>Quick Actions</h4>
            <div className="profile-quick-actions">
              <button className="profile-quick-btn" onClick={() => {
                sessionStorage.setItem('openAppointmentModal', 'true');
                navigate('/appointments');
              }}>
                <CalendarDays size={15} /> Schedule Appointment
              </button>
              <button className="profile-quick-btn" onClick={() => navigate('/medical-records')}>
                <FileText size={15} /> View Medical Records
              </button>
              <button className="profile-quick-btn" onClick={() => navigate('/billing')}>
                <CreditCard size={15} /> View Billing
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Patient Management</h1>
          <p>Manage patient profiles, history, and registration</p>
        </div>
        <div className="page-header-actions">
          <button
            className={`btn-outline ${showFilter ? 'active' : ''}`}
            onClick={() => setShowFilter(!showFilter)}
          >
            <Filter size={16} />
            Filter
            {activeFiltersCount > 0 && (
              <span className="filter-badge">{activeFiltersCount}</span>
            )}
          </button>
          <button className="btn-action" onClick={() => setShowModal(true)}><Plus size={16} /> New Patient</button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilter && (
        <div className="filter-panel">
          <div className="filter-panel-row">
            <div className="filter-group">
              <label>Gender</label>
              <select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })}>
                <option value="">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Blood Type</label>
              <select value={filters.bloodType} onChange={(e) => setFilters({ ...filters, bloodType: e.target.value })}>
                <option value="">All Blood Types</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Age Range</label>
              <div className="filter-age-range">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.ageMin}
                  onChange={(e) => setFilters({ ...filters, ageMin: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.ageMax}
                  onChange={(e) => setFilters({ ...filters, ageMax: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="filter-panel-actions">
            <button className="btn-outline" onClick={clearFilters}>Clear All</button>
            <button className="btn-action" onClick={() => setShowFilter(false)}>Apply Filters</button>
          </div>
        </div>
      )}

      <div className="tabs">
        <button className={`tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>Patient List</button>
        <button className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>Patient Profile</button>
      </div>

      {activeTab === 'profile' ? (
        renderProfile()
      ) : (
        <>
          <div className="search-bar">
            <Search />
            <input
              type="text"
              placeholder="Search patients by name, ID, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="patients-grid">
              {[1,2,3,4].map(i => <div key={i} className="loading-skeleton" style={{height: 200}}></div>)}
            </div>
          ) : filtered.length === 0 ? (
            search || activeFiltersCount > 0 ? (
              <EmptyState
                icon={Search}
                title="No Patients Found"
                description={search ? `No patients match "${search}". Try a different name, ID or email.` : 'No patients match the selected filters. Try adjusting your criteria.'}
                action={activeFiltersCount > 0 ? { label: 'Clear Filters', onClick: clearFilters } : undefined}
              />
            ) : (
              <EmptyState
                icon={Users}
                title="No Patients Yet"
                description="Get started by registering your first patient."
                action={{ label: 'Add Patient', onClick: () => setShowModal(true) }}
              />
            )
          ) : (
            <div className="patients-grid">
              {filtered.map((p) => (
                <div key={p.id} className="patient-card">
                  <div className="patient-card-top">
                    <div className="patient-avatar"><User size={22} /></div>
                    <div>
                      <div className="patient-name">{p.name}</div>
                      <div className="patient-id">ID: {p.pid} • {p.age} years old • {p.bloodType}</div>
                    </div>
                  </div>
                  <div className="patient-detail"><Phone size={15} /> {p.phone}</div>
                  <div className="patient-detail"><Mail size={15} /> <a href={`mailto:${p.email}`}>{p.email}</a></div>
                  <div className="patient-detail"><CalendarDays size={15} /> DOB: {p.dob}</div>
                  <div className="patient-card-actions">
                    <button
                      className="btn-view"
                      onClick={() => {
                        setSelectedPatient(p);
                        setActiveTab('profile');
                      }}
                    >
                      View Profile
                    </button>
                    <button className="btn-delete-sm" onClick={() => handleDelete(p.id)} title="Delete patient">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <CreatePatientModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={handlePatientCreated}
      />

      <EditPatientModal
        isOpen={showEditModal}
        patient={selectedPatient}
        onClose={() => setShowEditModal(false)}
        onUpdated={handlePatientUpdated}
      />
    </div>
  );
}
