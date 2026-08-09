import axios from 'axios';

// When bundled inside the API Gateway (same origin), use relative paths (empty string).
// In development with Vite, set VITE_API_BASE_URL=http://localhost:9000 in a .env file,
// or it defaults to the gateway URL for dev convenience.
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:9000';

const API = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Patient API ────────────────────────────────────────────────
export const patientAPI = {
  getAll:    ()           => API.get('/api/patients'),
  getById:   (id)         => API.get(`/api/patients/${id}`),
  create:    (data)       => API.post('/api/patients', data),
  update:    (id, data)   => API.put(`/api/patients/${id}`, data),
  delete:    (id)         => API.delete(`/api/patients/${id}`),
};

// ─── Appointment API ────────────────────────────────────────────
export const appointmentAPI = {
  getAll:      ()              => API.get('/api/appointments'),
  getById:     (id)            => API.get(`/api/appointments/${id}`),
  create:      (data)          => API.post('/api/appointments', data),
  update:      (id, data)      => API.put(`/api/appointments/${id}`, data),
  delete:      (id)            => API.delete(`/api/appointments/${id}`),
  getByMonth:  (year, month)   => API.get(`/api/appointments/by-month?year=${year}&month=${month}`),
  getByDate:   (date)          => API.get(`/api/appointments/by-date?date=${date}`),
  getByPatient:(patientId)     => API.get(`/api/appointments/patient/${patientId}`),
};

// ─── Medical Record API ─────────────────────────────────────────
export const recordAPI = {
  getAll:        ()              => API.get('/api/records'),
  getById:       (id)            => API.get(`/api/records/${id}`),
  getByPatientId:(patientId)     => API.get(`/api/records/patient/${patientId}`),
  create:        (data)          => API.post('/api/records', data),
  update:        (id, data)      => API.put(`/api/records/${id}`, data),
  delete:        (id)            => API.delete(`/api/records/${id}`),
};

// ─── Billing API ────────────────────────────────────────────────
export const billingAPI = {
  getAll:        ()              => API.get('/api/billing'),
  getById:       (id)            => API.get(`/api/billing/${id}`),
  getByPatientId:(patientId)     => API.get(`/api/billing/patient/${patientId}`),
  create:        (data)          => API.post('/api/billing', data),
  update:        (id, data)      => API.put(`/api/billing/${id}`, data),
  delete:        (id)            => API.delete(`/api/billing/${id}`),
};

export default API;
