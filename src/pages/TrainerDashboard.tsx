import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import { SeatMeter } from '../components/SeatMeter';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  EnrollmentStatus,
  TrainerEnrollment,
  TrainingProgram,
  TrainingStatus,
} from '../types/api';
import {
  formatDateRange,
  formatDateTime,
  toLocalDateTimeInputValue,
} from '../utils/date';

interface TrainingFormState {
  title: string;
  description: string;
  category: string;
  location: string;
  startDate: string;
  endDate: string;
  seatLimit: number;
  status: TrainingStatus;
}

function buildDefaultFormState(): TrainingFormState {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const tomorrowEnd = new Date(tomorrow.getTime() + 3 * 60 * 60 * 1000);
  return {
    title: '',
    description: '',
    category: 'Technical',
    location: 'Online / Virtual',
    startDate: toLocalDateTimeInputValue(tomorrow.toISOString()),
    endDate: toLocalDateTimeInputValue(tomorrowEnd.toISOString()),
    seatLimit: 10,
    status: 'OPEN',
  };
}

export function TrainerDashboard() {
  const { token, user } = useAuth();

  const [trainings, setTrainings] = useState<TrainingProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingTraining, setEditingTraining] = useState<TrainingProgram | null>(null);
  const [form, setForm] = useState<TrainingFormState>(buildDefaultFormState);
  const [saving, setSaving] = useState(false);

  const [rosterTraining, setRosterTraining] = useState<{
    id: string;
    title: string;
    seatLimit: number;
    enrolledCount: number;
    availableSeats: number;
  } | null>(null);
  const [rosterEnrollments, setRosterEnrollments] = useState<TrainerEnrollment[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [updatingEnrollmentId, setUpdatingEnrollmentId] = useState<string | null>(null);

  const loadTrainings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listTrainings(token, { mine: true });
      setTrainings(res.trainings);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load training programs');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTrainings();
  }, [loadTrainings]);

  const metrics = useMemo(() => {
    const totalPrograms = trainings.length;
    const totalCapacity = trainings.reduce((sum, t) => sum + t.seatLimit, 0);
    const totalEnrolled = trainings.reduce((sum, t) => sum + t.enrolledCount, 0);
    const totalAvailable = trainings.reduce((sum, t) => sum + t.availableSeats, 0);
    return { totalPrograms, totalCapacity, totalEnrolled, totalAvailable };
  }, [trainings]);

  const openCreateModal = () => {
    setEditingTraining(null);
    setForm(buildDefaultFormState());
    setShowFormModal(true);
  };

  const openEditModal = (training: TrainingProgram) => {
    setEditingTraining(training);
    setForm({
      title: training.title,
      description: training.description,
      category: training.category,
      location: training.location,
      startDate: toLocalDateTimeInputValue(training.startDate),
      endDate: toLocalDateTimeInputValue(training.endDate),
      seatLimit: training.seatLimit,
      status: training.status,
    });
    setShowFormModal(true);
  };

  const handleSaveTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        location: form.location.trim(),
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        seatLimit: Number(form.seatLimit),
        status: form.status,
      };

      if (editingTraining) {
        await apiClient.updateTraining(token, editingTraining.id, payload);
        setFeedback(`Updated "${payload.title}" successfully.`);
      } else {
        await apiClient.createTraining(token, payload);
        setFeedback(`Created "${payload.title}" successfully.`);
      }

      setShowFormModal(false);
      await loadTrainings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save training program');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTraining = async (training: TrainingProgram) => {
    if (!token) return;
    setError(null);
    setFeedback(null);

    try {
      await apiClient.deleteTraining(token, training.id);
      setFeedback(`Deleted "${training.title}".`);
      await loadTrainings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete training program');
    }
  };

  const openRoster = async (training: TrainingProgram) => {
    if (!token) return;
    setRosterLoading(true);
    setError(null);
    try {
      const res = await apiClient.getTrainingEnrollments(token, training.id);
      setRosterTraining(res.training);
      setRosterEnrollments(res.enrollments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load enrolled employees');
    } finally {
      setRosterLoading(false);
    }
  };

  const handleStatusUpdate = async (enrollmentId: string, nextStatus: EnrollmentStatus) => {
    if (!token || !rosterTraining) return;
    setUpdatingEnrollmentId(enrollmentId);
    setError(null);
    try {
      await apiClient.updateEnrollmentStatus(token, enrollmentId, nextStatus);
      const [rosterRes] = await Promise.all([
        apiClient.getTrainingEnrollments(token, rosterTraining.id),
        loadTrainings(),
      ]);
      setRosterTraining(rosterRes.training);
      setRosterEnrollments(rosterRes.enrollments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update enrollment status');
    } finally {
      setUpdatingEnrollmentId(null);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Trainer Workspace</h1>
          <p className="page-subtitle">
            Welcome, {user?.name}. Create training programs, enforce seat capacity, and review enrolled employees.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadTrainings}
            className="btn btn-secondary"
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/trainer/enrollments" className="btn btn-secondary">
            <Users size={15} />
            All Enrollments
          </Link>
          <button type="button" onClick={openCreateModal} className="btn btn-primary">
            <Plus size={16} />
            Create Training
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">My Training Programs</div>
          <div className="stat-value">{metrics.totalPrograms}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Seat Capacity</div>
          <div className="stat-value">{metrics.totalCapacity}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Enrolled Employees</div>
          <div className="stat-value">{metrics.totalEnrolled}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Available Seats</div>
          <div className="stat-value">{metrics.totalAvailable}</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading your training programs...</div>
      ) : trainings.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600 }}>No training programs created yet.</p>
          <p style={{ margin: '0.35rem 0 1rem', fontSize: '0.88rem' }}>
            Publish your first training program with a seat limit so employees can enroll.
          </p>
          <button type="button" onClick={openCreateModal} className="btn btn-primary">
            <Plus size={16} />
            Create Training Program
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {trainings.map((training) => (
            <article key={training.id} className="card">
              <div className="card-header">
                <div>
                  <span className="badge badge-category" style={{ marginBottom: '0.45rem' }}>
                    {training.category}
                  </span>
                  <h2 className="card-title">{training.title}</h2>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', alignItems: 'flex-end' }}>
                  <StatusBadge status={training.status} />
                  {training.isFull && <StatusBadge status="FULL" />}
                </div>
              </div>

              <p className="card-description">{training.description}</p>

              <div className="meta-list">
                <div className="meta-item">
                  <Calendar size={15} />
                  <span>{formatDateRange(training.startDate, training.endDate)}</span>
                </div>
                <div className="meta-item">
                  <MapPin size={15} />
                  <span>{training.location}</span>
                </div>
              </div>

              <SeatMeter
                enrolledCount={training.enrolledCount}
                seatLimit={training.seatLimit}
              />

              <div className="card-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openRoster(training)}
                >
                  <Users size={14} />
                  Enrolled ({training.enrolledCount})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(training)}
                >
                  <Edit3 size={14} />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDeleteTraining(training)}
                  title="Delete training program"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showFormModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Training form">
          <div className="modal-panel">
            <div className="modal-header">
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                {editingTraining ? 'Edit Training Program' : 'Create Training Program'}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowFormModal(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTraining} className="form-grid">
              <div>
                <label htmlFor="tr-title" className="field-label">
                  Program Title
                </label>
                <input
                  id="tr-title"
                  type="text"
                  className="input"
                  placeholder="e.g., Kubernetes Production Bootcamp"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  minLength={3}
                  required
                />
              </div>

              <div>
                <label htmlFor="tr-desc" className="field-label">
                  Description
                </label>
                <textarea
                  id="tr-desc"
                  className="textarea"
                  rows={3}
                  placeholder="Outline learning objectives, prerequisites, and target audience..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  minLength={10}
                  required
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label htmlFor="tr-category" className="field-label">
                    Category
                  </label>
                  <input
                    id="tr-category"
                    type="text"
                    className="input"
                    placeholder="Technical, Leadership, Security..."
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="tr-location" className="field-label">
                    Location / Format
                  </label>
                  <input
                    id="tr-location"
                    type="text"
                    className="input"
                    placeholder="Room 302 or Zoom"
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label htmlFor="tr-start" className="field-label">
                    Start Date &amp; Time
                  </label>
                  <input
                    id="tr-start"
                    type="datetime-local"
                    className="input"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="tr-end" className="field-label">
                    End Date &amp; Time
                  </label>
                  <input
                    id="tr-end"
                    type="datetime-local"
                    className="input"
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div>
                  <label htmlFor="tr-seats" className="field-label">
                    Seat Limit (Capacity)
                  </label>
                  <input
                    id="tr-seats"
                    type="number"
                    min={1}
                    max={10000}
                    className="input"
                    value={form.seatLimit}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, seatLimit: Number(e.target.value) || 1 }))
                    }
                    required
                  />
                </div>
                <div>
                  <label htmlFor="tr-status" className="field-label">
                    Enrollment Status
                  </label>
                  <select
                    id="tr-status"
                    className="select"
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as TrainingStatus }))
                    }
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowFormModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving
                    ? 'Saving...'
                    : editingTraining
                      ? 'Save Changes'
                      : 'Publish Training'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {(rosterLoading || rosterTraining) && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Enrolled employees"
        >
          <div className="modal-panel" style={{ maxWidth: '820px' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                  {rosterTraining ? `Enrolled Employees — ${rosterTraining.title}` : 'Loading roster...'}
                </h2>
                {rosterTraining && (
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {rosterTraining.enrolledCount} / {rosterTraining.seatLimit} seats occupied ·{' '}
                    {rosterTraining.availableSeats} available
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setRosterTraining(null);
                  setRosterEnrollments([]);
                }}
                aria-label="Close roster modal"
              >
                <X size={16} />
              </button>
            </div>

            {rosterLoading ? (
              <p style={{ color: 'var(--text-secondary)' }}>Loading enrolled employees...</p>
            ) : rosterEnrollments.length === 0 ? (
              <div className="empty-state">No employees have enrolled in this training yet.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Enrolled On</th>
                      <th>Status</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rosterEnrollments.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{item.employeeName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {item.employeeEmail}
                          </div>
                        </td>
                        <td>{item.employeeDepartment || '—'}</td>
                        <td>{formatDateTime(item.enrolledAt)}</td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {item.status !== 'COMPLETED' && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={updatingEnrollmentId === item.id}
                                onClick={() => handleStatusUpdate(item.id, 'COMPLETED')}
                              >
                                Complete
                              </button>
                            )}
                            {item.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={updatingEnrollmentId === item.id}
                                onClick={() => handleStatusUpdate(item.id, 'CANCELLED')}
                              >
                                Cancel
                              </button>
                            )}
                            {item.status === 'CANCELLED' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={updatingEnrollmentId === item.id}
                                onClick={() => handleStatusUpdate(item.id, 'ENROLLED')}
                              >
                                Re-enroll
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
