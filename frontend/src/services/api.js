import axios from 'axios';

const API_BASE_URL = '/api';
const AUTH_TOKEN_KEY = 'linkvault_token';
const AUTH_USER_KEY = 'linkvault_user';

function hasWindow() {
  return typeof window !== 'undefined';
}

export function getAuthToken() {
  if (!hasWindow()) return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function getStoredUser() {
  if (!hasWindow()) return null;

  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (error) {
    localStorage.removeItem(AUTH_USER_KEY);
    return null;
  }
}

export function setAuthSession(token, user) {
  if (!hasWindow()) return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  if (!hasWindow()) return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function registerUser(data) {
  const response = await api.post('/auth/register', data);
  return response.data;
}

export async function loginUser(data) {
  const response = await api.post('/auth/login', data);
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function uploadText(data) {
  const response = await api.post('/uploads/text', data);
  return response.data;
}

export async function uploadFile(formData) {
  const response = await api.post('/uploads/file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function getUpload(id, password = null) {
  const params = password ? { password } : {};
  const response = await api.get(`/uploads/${id}`, { params });
  return response.data;
}

export async function checkPassword(id) {
  const response = await api.get(`/uploads/${id}/check`);
  return response.data;
}

export async function getMyUploads() {
  const response = await api.get('/uploads/my');
  return response.data;
}

export function getDownloadUrl(id, password = null, token = null) {
  const baseUrl = `${API_BASE_URL}/uploads/${id}/download`;
  const params = new URLSearchParams();

  if (password) params.set('password', password);
  if (token) params.set('token', token);

  const query = params.toString();
  return query ? `${baseUrl}?${query}` : baseUrl;
}

export async function deleteUpload(id, deleteToken = null) {
  const config = deleteToken ? { params: { deleteToken } } : {};
  const response = await api.delete(`/uploads/${id}`, config);
  return response.data;
}

export async function healthCheck() {
  const response = await api.get('/health');
  return response.data;
}

export default api;
