import axios from "axios";

const defaultApiUrl =
  typeof window !== "undefined" && window.location.port === "5000"
    ? `${window.location.origin}/api`
    : "http://localhost:5000/api";

const API_URL = import.meta.env.VITE_API_URL || defaultApiUrl;

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pizzacraft_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
