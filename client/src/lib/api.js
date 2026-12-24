import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8787";

export const api = axios.create({ baseURL: `${API_BASE}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("fl-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errMsg(e, fallback = "Something went wrong. Try again.") {
  return e?.response?.data?.error || fallback;
}

export function fileUrl(path) {
  if (!path) return null;
  return path.startsWith("http") ? path : `${API_BASE}${path}`;
}
