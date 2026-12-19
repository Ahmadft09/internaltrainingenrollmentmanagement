import { EnrollmentStatus, TrainingStatus } from '../types/api';

export function StatusBadge({
  status,
}: {
  status: TrainingStatus | EnrollmentStatus | 'FULL';
}) {
  const classMap: Record<string, string> = {
    OPEN: 'badge badge-open',
    CLOSED: 'badge badge-closed',
    FULL: 'badge badge-full',
    ENROLLED: 'badge badge-enrolled',
    COMPLETED: 'badge badge-completed',
    CANCELLED: 'badge badge-cancelled',
  };

  return <span className={classMap[status] || 'badge'}>{status}</span>;
}
