import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nexus-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("nexus-token")) {
      localStorage.removeItem("nexus-token");
      localStorage.removeItem("nexus-user");
      window.dispatchEvent(new Event("nexus:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error) {
  return error.response?.data?.error?.message || error.message || "Something went wrong. Please try again.";
}

export default api;
