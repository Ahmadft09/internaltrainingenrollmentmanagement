import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import App from '../src/App';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { SeatMeter } from '../src/components/SeatMeter';
import { AuthProvider } from '../src/context/AuthContext';

describe('Frontend UI & Role Guard Tests', () => {
  it('renders login page for unauthenticated users', async () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('redirects employee away from trainer-only route', async () => {
    localStorage.setItem('trainhub_jwt_token', 'fake-token');
    localStorage.setItem(
      'trainhub_user',
      JSON.stringify({
        id: 'u1',
        name: 'Alice',
        email: 'alice@company.com',
        role: 'EMPLOYEE',
        department: 'Engineering',
        createdAt: '2026-01-01T00:00:00.000Z',
      })
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            user: {
              id: 'u1',
              name: 'Alice',
              email: 'alice@company.com',
              role: 'EMPLOYEE',
              department: 'Engineering',
              createdAt: '2026-01-01T00:00:00.000Z',
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <MemoryRouter initialEntries={['/trainer']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/trainer"
              element={
                <ProtectedRoute allowedRoles={['TRAINER']}>
                  <div>Trainer Secret View</div>
                </ProtectedRoute>
              }
            />
            <Route path="/employee" element={<div>Employee Home</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Employee Home')).toBeInTheDocument();
    });
    expect(screen.queryByText('Trainer Secret View')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('displays seat availability and full state accurately in SeatMeter', () => {
    const { rerender } = render(<SeatMeter enrolledCount={3} seatLimit={5} />);
    expect(screen.getByText('3 / 5 seats filled')).toBeInTheDocument();
    expect(screen.getByText('2 available')).toBeInTheDocument();

    rerender(<SeatMeter enrolledCount={5} seatLimit={5} />);
    expect(screen.getByText('5 / 5 seats filled')).toBeInTheDocument();
    expect(screen.getByText('Full (0 left)')).toBeInTheDocument();
  });
});
