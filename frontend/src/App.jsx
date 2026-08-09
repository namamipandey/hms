import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Appointments from './pages/Appointments';
import MedicalRecords from './pages/MedicalRecords';
import Billing from './pages/Billing';
import { ToastProvider } from './context/ToastContext';
import API from './api';
import './index.css';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);

  // On startup: check for existing token in localStorage
  useEffect(() => {
    const token = localStorage.getItem('hms_token');
    if (token) {
      setAuthenticated(true);
    }
  }, []);

  // Axios request interceptor — attach Authorization header to every request
  useEffect(() => {
    const requestInterceptor = API.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('hms_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Axios response interceptor — handle 401 by logging out
    const responseInterceptor = API.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          localStorage.removeItem('hms_token');
          localStorage.removeItem('hms_user');
          setAuthenticated(false);
        }
        return Promise.reject(error);
      }
    );

    // Cleanup interceptors on unmount
    return () => {
      API.interceptors.request.eject(requestInterceptor);
      API.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  function handleLogin(token) {
    setAuthenticated(true);
  }

  function handleLogout() {
    localStorage.removeItem('hms_token');
    localStorage.removeItem('hms_user');
    setAuthenticated(false);
  }

  if (!authenticated) {
    return <ToastProvider><Login onLogin={handleLogin} /></ToastProvider>;
  }

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout onLogout={handleLogout} />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/medical-records" element={<MedicalRecords />} />
            <Route path="/billing" element={<Billing />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
