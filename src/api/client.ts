import {
  AuthResponse,
  EmployeeEnrollment,
  EnrollmentStatus,
  TrainerEnrollment,
  TrainingEnrollmentsResponse,
  TrainingProgram,
  TrainingStatus,
  UserRole,
  UserSummary,
} from '../types/api';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'Unable to connect to the server. If the backend is waking up, please wait a moment and try again.',
      'NETWORK_ERROR'
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.message || `Request failed with status ${response.status}`,
      payload?.code || 'API_ERROR'
    );
  }

  return payload.data as T;
}

export const apiClient = {
  register(body: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department?: string;
  }) {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  login(body: { email: string; password: string }) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  me(token: string) {
    return request<{ user: UserSummary }>('/api/auth/me', { method: 'GET' }, token);
  },

  listTrainings(
    token: string,
    params?: { search?: string; category?: string; status?: string; mine?: boolean }
  ) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category && params.category !== 'ALL') query.set('category', params.category);
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.mine) query.set('mine', 'true');
    const qs = query.toString();
    return request<{ trainings: TrainingProgram[] }>(
      `/api/trainings${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token
    );
  },

  createTraining(
    token: string,
    body: {
      title: string;
      description: string;
      category: string;
      location: string;
      startDate: string;
      endDate: string;
      seatLimit: number;
      status: TrainingStatus;
    }
  ) {
    return request<{ training: TrainingProgram }>(
      '/api/trainings',
      { method: 'POST', body: JSON.stringify(body) },
      token
    );
  },

  updateTraining(
    token: string,
    trainingId: string,
    body: Partial<{
      title: string;
      description: string;
      category: string;
      location: string;
      startDate: string;
      endDate: string;
      seatLimit: number;
      status: TrainingStatus;
    }>
  ) {
    return request<{ training: TrainingProgram }>(
      `/api/trainings/${trainingId}`,
      { method: 'PUT', body: JSON.stringify(body) },
      token
    );
  },

  deleteTraining(token: string, trainingId: string) {
    return request<void>(`/api/trainings/${trainingId}`, { method: 'DELETE' }, token);
  },

  getTrainingEnrollments(token: string, trainingId: string) {
    return request<TrainingEnrollmentsResponse>(
      `/api/trainings/${trainingId}/enrollments`,
      { method: 'GET' },
      token
    );
  },

  enrollInTraining(token: string, body: { trainingId: string; notes?: string }) {
    return request<{ enrollment: EmployeeEnrollment }>(
      '/api/enrollments',
      { method: 'POST', body: JSON.stringify(body) },
      token
    );
  },

  getMyEnrollments(token: string) {
    return request<{ enrollments: EmployeeEnrollment[] }>(
      '/api/enrollments/my',
      { method: 'GET' },
      token
    );
  },

  cancelMyEnrollment(token: string, enrollmentId: string) {
    return request<{ enrollment: EmployeeEnrollment }>(
      `/api/enrollments/${enrollmentId}/cancel`,
      { method: 'PATCH' },
      token
    );
  },

  getTrainerEnrollments(token: string, params?: { trainingId?: string; status?: string }) {
    const query = new URLSearchParams();
    if (params?.trainingId) query.set('trainingId', params.trainingId);
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    const qs = query.toString();
    return request<{ enrollments: TrainerEnrollment[] }>(
      `/api/enrollments/trainer${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token
    );
  },

  updateEnrollmentStatus(token: string, enrollmentId: string, status: EnrollmentStatus) {
    return request<{ enrollment: TrainerEnrollment }>(
      `/api/enrollments/${enrollmentId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    );
  },
};
