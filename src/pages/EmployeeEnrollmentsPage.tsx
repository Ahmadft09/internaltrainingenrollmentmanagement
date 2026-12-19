import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { EmployeeEnrollment, EnrollmentStatus } from '../types/api';
import { formatDateRange, formatDateTime } from '../utils/date';

export function EmployeeEnrollmentsPage() {
  const { token } = useAuth();

  const [enrollments, setEnrollments] = useState<EmployeeEnrollment[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnrollmentStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadEnrollments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getMyEnrollments(token);
      setEnrollments(res.enrollments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load your enrollments');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return enrollments;
    return enrollments.filter((e) => e.status === statusFilter);
  }, [enrollments, statusFilter]);

  const handleCancel = async (enrollment: EmployeeEnrollment) => {
    if (!token) return;
    setError(null);
    setFeedback(null);
    setCancellingId(enrollment.id);

    try {
      await apiClient.cancelMyEnrollment(token, enrollment.id);
      setFeedback(`Cancelled enrollment for "${enrollment.trainingTitle}".`);
      await loadEnrollments();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to cancel enrollment');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Enrollments</h1>
          <p className="page-subtitle">
            Track your training enrollment status and manage active registrations.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadEnrollments}
            className="btn btn-secondary"
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/employee" className="btn btn-primary">
            <ArrowLeft size={15} />
            Back to Catalog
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
          aria-label="Filter enrollments by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | EnrollmentStatus)}
        >
          <option value="ALL">All Enrollment Statuses</option>
          <option value="ENROLLED">Enrolled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Loading enrollment records...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600 }}>No enrollments found.</p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
            Visit the training catalog to enroll in available programs.
          </p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Training Program</th>
                  <th>Trainer</th>
                  <th>Schedule &amp; Location</th>
                  <th>Enrolled On</th>
                  <th>Seat Capacity</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.trainingTitle}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.trainingCategory}
                      </div>
                    </td>
                    <td>{item.trainerName}</td>
                    <td>
                      <div>{formatDateRange(item.trainingStartDate, item.trainingEndDate)}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.trainingLocation}
                      </div>
                    </td>
                    <td>{formatDateTime(item.enrolledAt)}</td>
                    <td>
                      {item.enrolledCount} / {item.seatLimit}
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      {item.status === 'ENROLLED' ? (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={cancellingId === item.id}
                          onClick={() => handleCancel(item)}
                        >
                          {cancellingId === item.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                      )}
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
