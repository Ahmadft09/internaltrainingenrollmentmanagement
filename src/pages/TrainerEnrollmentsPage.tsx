import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { EnrollmentStatus, TrainerEnrollment, TrainingProgram } from '../types/api';
import { formatDateTime } from '../utils/date';

export function TrainerEnrollmentsPage() {
  const { token } = useAuth();

  const [trainings, setTrainings] = useState<TrainingProgram[]>([]);
  const [enrollments, setEnrollments] = useState<TrainerEnrollment[]>([]);
  const [trainingFilter, setTrainingFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnrollmentStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [trainingsRes, enrollmentsRes] = await Promise.all([
        apiClient.listTrainings(token, { mine: true }),
        apiClient.getTrainerEnrollments(token, {
          trainingId: trainingFilter || undefined,
          status: statusFilter,
        }),
      ]);
      setTrainings(trainingsRes.trainings);
      setEnrollments(enrollmentsRes.enrollments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load enrollments overview');
    } finally {
      setLoading(false);
    }
  }, [token, trainingFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (enrollmentId: string, nextStatus: EnrollmentStatus) => {
    if (!token) return;
    setUpdatingId(enrollmentId);
    setError(null);
    setFeedback(null);
    try {
      await apiClient.updateEnrollmentStatus(token, enrollmentId, nextStatus);
      setFeedback(`Enrollment status updated to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update enrollment status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Enrollment Overview</h1>
          <p className="page-subtitle">
            Monitor all employee enrollments across your training programs.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={loadData} className="btn btn-secondary" disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/trainer" className="btn btn-primary">
            <ArrowLeft size={15} />
            Back to Trainings
          </Link>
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

      <div className="toolbar">
        <select
          className="select toolbar-select"
          aria-label="Filter by training program"
          value={trainingFilter}
          onChange={(e) => setTrainingFilter(e.target.value)}
        >
          <option value="">All My Trainings</option>
          {trainings.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title} ({t.enrolledCount}/{t.seatLimit})
            </option>
          ))}
        </select>

        <select
          className="select toolbar-select"
          aria-label="Filter by enrollment status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | EnrollmentStatus)}
        >
          <option value="ALL">All Statuses</option>
          <option value="ENROLLED">Enrolled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Loading enrollment records...</div>
      ) : enrollments.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600 }}>No enrollments match your current filters.</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Training Program</th>
                  <th>Enrolled On</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.employeeName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.employeeEmail}
                      </div>
                    </td>
                    <td>{item.employeeDepartment || '—'}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.trainingTitle}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Seat Limit: {item.seatLimit}
                      </div>
                    </td>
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
                            disabled={updatingId === item.id}
                            onClick={() => handleStatusChange(item.id, 'COMPLETED')}
                          >
                            Mark Completed
                          </button>
                        )}
                        {item.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={updatingId === item.id}
                            onClick={() => handleStatusChange(item.id, 'CANCELLED')}
                          >
                            Cancel
                          </button>
                        )}
                        {item.status === 'CANCELLED' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={updatingId === item.id}
                            onClick={() => handleStatusChange(item.id, 'ENROLLED')}
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
