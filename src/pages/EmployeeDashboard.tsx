import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, RefreshCw, User as UserIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import { SeatMeter } from '../components/SeatMeter';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { EmployeeEnrollment, TrainingProgram } from '../types/api';
import { formatDateRange } from '../utils/date';

export function EmployeeDashboard() {
  const { token, user } = useAuth();

  const [trainings, setTrainings] = useState<TrainingProgram[]>([]);
  const [myEnrollments, setMyEnrollments] = useState<EmployeeEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'AVAILABLE'>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [trainingsRes, enrollmentsRes] = await Promise.all([
        apiClient.listTrainings(token),
        apiClient.getMyEnrollments(token),
      ]);
      setTrainings(trainingsRes.trainings);
      setMyEnrollments(enrollmentsRes.enrollments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load training programs');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set(trainings.map((t) => t.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [trainings]);

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainings.filter((t) => {
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q) &&
        !t.trainerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) {
        return false;
      }
      if (availabilityFilter === 'AVAILABLE' && (t.status !== 'OPEN' || t.isFull)) {
        return false;
      }
      return true;
    });
  }, [trainings, search, categoryFilter, availabilityFilter]);

  const activeEnrollmentCount = useMemo(
    () => myEnrollments.filter((e) => e.status === 'ENROLLED').length,
    [myEnrollments]
  );
  const completedCount = useMemo(
    () => myEnrollments.filter((e) => e.status === 'COMPLETED').length,
    [myEnrollments]
  );
  const openWithSeatsCount = useMemo(
    () => trainings.filter((t) => t.status === 'OPEN' && !t.isFull).length,
    [trainings]
  );

  const handleEnroll = async (training: TrainingProgram) => {
    if (!token) return;
    setError(null);
    setFeedback(null);
    setEnrollingId(training.id);

    try {
      await apiClient.enrollInTraining(token, { trainingId: training.id });
      setFeedback(`Enrolled in "${training.title}" successfully.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to enroll in training');
      await loadData();
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Training Catalog</h1>
          <p className="page-subtitle">
            Welcome, {user?.name}. Browse live training availability and enroll in open sessions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={loadData} className="btn btn-secondary" disabled={loading}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/employee/enrollments" className="btn btn-primary">
            View My Enrollments ({activeEnrollmentCount + completedCount})
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Programs</div>
          <div className="stat-value">{trainings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open With Seats</div>
          <div className="stat-value">{openWithSeatsCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">My Active Enrollments</div>
          <div className="stat-value">{activeEnrollmentCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Trainings</div>
          <div className="stat-value">{completedCount}</div>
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
        <input
          type="search"
          className="input toolbar-search"
          placeholder="Search by training title, description, or trainer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="select toolbar-select"
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'ALL' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
        <select
          className="select toolbar-select"
          aria-label="Filter by availability"
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value as 'ALL' | 'AVAILABLE')}
        >
          <option value="ALL">All Statuses</option>
          <option value="AVAILABLE">Open &amp; Seats Available</option>
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Loading training programs from database...</div>
      ) : filteredTrainings.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 600 }}>No matching training programs found.</p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
            Try adjusting your filters or check back when trainers publish new programs.
          </p>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredTrainings.map((training) => {
            const isEnrolled =
              training.myEnrollmentStatus === 'ENROLLED' ||
              training.myEnrollmentStatus === 'COMPLETED';
            const canEnroll =
              !isEnrolled && training.status === 'OPEN' && !training.isFull;

            return (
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
                    <UserIcon size={15} />
                    <span>Trainer: {training.trainerName}</span>
                  </div>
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
                  {isEnrolled ? (
                    <div
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontWeight: 600,
                          fontSize: '0.86rem',
                          color: 'var(--success)',
                        }}
                      >
                        <CheckCircle2 size={16} />
                        {training.myEnrollmentStatus}
                      </span>
                      <Link to="/employee/enrollments" className="btn btn-secondary btn-sm">
                        Manage Status
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={!canEnroll || enrollingId === training.id}
                      onClick={() => handleEnroll(training)}
                    >
                      {enrollingId === training.id
                        ? 'Enrolling...'
                        : training.status !== 'OPEN'
                          ? 'Registration Closed'
                          : training.isFull
                            ? 'Seat Limit Reached'
                            : 'Enroll Now'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
