// src/api.js — Helper untuk fetch ke backend
import { API_BASE } from './config';

let authToken = null;

export function setToken(token) { authToken = token; }
export function getToken() { return authToken; }
export function clearToken() { authToken = null; }

export async function apiFetch(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  return fetch(`${API_BASE}${endpoint}`, { ...options, headers });
}
