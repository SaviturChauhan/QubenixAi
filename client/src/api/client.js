import axios from "axios";

const normalizeApiBaseUrl = (raw) => {
  const cleaned = (raw || "http://localhost:5001/api/v1").trim().replace(/\/+$/, "");
  return cleaned.endsWith("/api/v1") ? cleaned : `${cleaned}/api/v1`;
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("qubenix_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginEndpoint = error.config?.url?.includes("/auth/login");

    if (status === 401 && !isLoginEndpoint) {
      localStorage.removeItem("qubenix_token");
      localStorage.removeItem("qubenix_user");
      window.dispatchEvent(new Event("qubenix:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = "Something went wrong") => {
  if (!error?.response) {
    if (error?.code === "ECONNABORTED") {
      return "Server is waking up or timed out. Please retry in a moment.";
    }
    return "Unable to reach the API server. Check your connection and retry.";
  }
  return error.response?.data?.message || error.message || fallback;
};

export default apiClient;
