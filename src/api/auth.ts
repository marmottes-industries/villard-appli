import { apiClient } from './client';
import type { PropertyMembership } from './properties';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refresh_token: string;
}

export interface RefreshResponse {
  token: string;
  refresh_token: string;
}

export interface User {
  '@id': string;
  uuid: string;
  username: string;
  email?: string | null;
  roles: string[];
  /**
   * Logements de l'utilisateur, avec son rôle local dans chacun. Le logement est
   * embarqué (pas une IRI) : c'est tout ce qu'il faut pour amorcer le sélecteur.
   * Absent des builds d'API antérieurs au multi-logements — d'où l'optionnalité.
   */
  memberships?: PropertyMembership[];
}

export const authApi = {
  login: (payload: LoginPayload) => apiClient.post<LoginResponse>('/api/login', payload),
  refresh: (refresh_token: string) => apiClient.post<RefreshResponse>('/api/token/refresh', { refresh_token }),
  me: () => apiClient.get<User>('/api/me'),
};
