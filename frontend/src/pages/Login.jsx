import { useState } from 'react';
import { Activity, Lock, AlertCircle } from 'lucide-react';
import API from '../api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await API.post('/api/auth/login', {
        username: email,
        email: email,
        password: password,
      });

      const { token, username, role, displayName } = res.data;

      // Store token and user info in localStorage
      localStorage.setItem('hms_token', token);
      localStorage.setItem('hms_user', JSON.stringify({ username, role, displayName }));

      onLogin(token);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        setError('Invalid email or password. Please try again.');
      } else {
        setError('Unable to connect to the server. Please try later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-logo">
          <Activity size={32} />
        </div>
        <h1>HealthCare HMS</h1>
        <p className="subtitle">Healthcare Management System</p>

        <div className="login-card">
          <h2>Sign In to Continue</h2>

          {error && (
            <div className="login-error">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email / Username</label>
              <input
                type="text"
                placeholder="admin or doctor@hospital.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              <Lock size={18} />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-title">Demo Credentials:</div>
            <p><strong>Admin:</strong> admin / admin123</p>
            <p><strong>Doctor:</strong> doctor@hospital.com / doctor123</p>
          </div>
        </div>

        <div className="login-footer">
          <p>Protected by industry-standard encryption</p>
          <p>JWT-based authentication with secure token management</p>
        </div>
      </div>
    </div>
  );
}
