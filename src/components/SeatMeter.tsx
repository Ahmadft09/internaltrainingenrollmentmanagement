export function SeatMeter({
  enrolledCount,
  seatLimit,
}: {
  enrolledCount: number;
  seatLimit: number;
}) {
  const availableSeats = Math.max(seatLimit - enrolledCount, 0);
  const pct = seatLimit > 0 ? Math.min(100, Math.round((enrolledCount / seatLimit) * 100)) : 100;
  const fillColor =
    availableSeats === 0 ? '#dc2626' : pct >= 75 ? '#d97706' : '#2563eb';

  return (
    <div className="seat-meter">
      <div className="seat-meter-row">
        <span>
          {enrolledCount} / {seatLimit} seats filled
        </span>
        <span style={{ color: availableSeats === 0 ? 'var(--danger)' : 'var(--success)' }}>
          {availableSeats === 0 ? 'Full (0 left)' : `${availableSeats} available`}
        </span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${pct}%`, backgroundColor: fillColor }}
        />
      </div>
    </div>
  );
}
