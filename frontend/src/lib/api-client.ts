import axios from "axios";

const prefix = import.meta.env.VITE_API_BASE_URL ?? "";

export const api = axios.create({
  baseURL: prefix ? `${prefix.replace(/\/$/, "")}/api/v1` : "/api/v1",
  headers: { "Content-Type": "application/json" },
});

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

api.interceptors.request.use((cfg) => {
  if (authToken) cfg.headers.Authorization = `Bearer ${authToken}`;
  return cfg;
});
