/**
 * Cliente HTTP Seguro para Comunicação com o Backend NestJS (Agon API v1)
 * Envia Bearer Tokens JWT, trata CORS e garante sanitização e sincronização.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
const TOKEN_KEY = 'agon_jwt_token';

export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
  error?: string;
  message?: string | string[];
}

export class AgonApiClient {
  static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  static setToken(token: string | null) {
    if (typeof window === 'undefined') return;
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  private static async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>)
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const result: ApiResponse<T> = await response.json().catch(() => ({
      success: false,
      statusCode: response.status,
      data: null as any,
      timestamp: new Date().toISOString(),
      message: 'Falha na resposta do servidor.'
    }));

    if (!response.ok || !result.success) {
      const errorMsg = Array.isArray(result.message) 
        ? result.message.join(', ') 
        : result.message || result.error || 'Erro na requisição.';
      throw new Error(errorMsg);
    }

    return result.data;
  }

  // --- AUTENTICAÇÃO ---
  static async register(name: string, email: string, password: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    if (data?.token) {
      this.setToken(data.token);
    }
    return data;
  }

  static async login(email: string, password: string) {
    const data = await this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data?.token) {
      this.setToken(data.token);
    }
    return data;
  }

  static async getMe() {
    return this.request<any>('/auth/me', { method: 'GET' });
  }

  static logout() {
    this.setToken(null);
  }

  // --- ROTINAS ---
  static async getRoutines() {
    return this.request<any[]>('/routines', { method: 'GET' });
  }

  static async saveRoutine(routine: any) {
    return this.request<any>('/routines', {
      method: 'POST',
      body: JSON.stringify({
        id: routine.id,
        name: routine.name,
        description: routine.description,
        days: routine.days,
        isActive: routine.isActive
      })
    });
  }

  static async deleteRoutine(routineId: string) {
    return this.request<any>(`/routines/${routineId}`, { method: 'DELETE' });
  }

  static async activateRoutine(routineId: string) {
    return this.request<any>(`/routines/${routineId}/activate`, { method: 'PATCH' });
  }

  // --- TREINOS E VOLUME LOAD ---
  static async saveWorkoutSession(session: any) {
    return this.request<any>('/workouts/session', {
      method: 'POST',
      body: JSON.stringify({
        id: session.id,
        dayName: session.dayName,
        routineId: session.routineId,
        routineDayId: session.routineDayId,
        routineName: session.routineName,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        durationSeconds: session.durationSeconds,
        exercises: session.exercises,
        cardios: session.cardios,
        totalVolumeKg: session.totalVolumeKg,
        userBodyweightKg: session.userBodyweightKg
      })
    });
  }

  static async getWorkoutHistory(limit = 30) {
    return this.request<any[]>(`/workouts/history?limit=${limit}`, { method: 'GET' });
  }

  static async logBodyweight(weightKg: number, date?: string) {
    return this.request<any>('/workouts/bodyweight', {
      method: 'POST',
      body: JSON.stringify({ weightKg, date })
    });
  }
}
