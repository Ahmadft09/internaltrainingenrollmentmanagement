import React, { useState } from 'react';
import { GraduationCap, UserPlus } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/api';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('EMPLOYEE');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'TRAINER' ? '/trainer' : '/employee'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        department: department.trim() || undefined,
      });
      navigate(created.role === 'TRAINER' ? '/trainer' : '/employee', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to register account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '500px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
          <span className="brand-icon">
            <GraduationCap size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>TrainHub</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Internal Training Enrollment System
            </div>
          </div>
        </div>

        <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem', fontWeight: 800 }}>
          Create Account
        </h1>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Register as an Employee or Trainer to get started
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div>
            <span className="field-label">Select Role</span>
            <div className="role-selector">
              <button
                type="button"
                className={`role-option ${role === 'EMPLOYEE' ? 'selected' : ''}`}
                onClick={() => setRole('EMPLOYEE')}
              >
                <div className="role-option-title">Employee</div>
                <div className="role-option-desc">Browse &amp; enroll in training programs</div>
              </button>
              <button
                type="button"
                className={`role-option ${role === 'TRAINER' ? 'selected' : ''}`}
                onClick={() => setRole('TRAINER')}
              >
                <div className="role-option-title">Trainer</div>
                <div className="role-option-desc">Create trainings &amp; manage enrollments</div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-name" className="field-label">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              className="input"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              required
            />
          </div>

          <div className="form-row-2">
            <div>
              <label htmlFor="reg-email" className="field-label">
                Work Email
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="jane@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="reg-dept" className="field-label">
                Department (Optional)
              </label>
              <input
                id="reg-dept"
                type="text"
                className="input"
                placeholder="Engineering, HR..."
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="field-label">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              className="input"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Creating account...' : `Register as ${role}`}
          </button>
        </form>

        <p style={{ marginTop: '1.25rem', marginBottom: 0, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
