import axios from "axios";
import { BACKEND_BASE_URL } from "../configs/network";

const httpService = axios.create({
  baseURL: BACKEND_BASE_URL,
  withCredentials: true,
});
const httpServiceInterceptor = axios.create({
  baseURL: BACKEND_BASE_URL,
  withCredentials: true,
});

let csrfTokenPromise = null;

const getCsrfToken = () => {
  if (!csrfTokenPromise) {
    csrfTokenPromise = httpService
      .get("/api/csrf-token")
      .then((res) => res.data.csrfToken)
      .catch((error) => {
        csrfTokenPromise = null;
        throw error;
      });
  }
  return csrfTokenPromise;
};

const attachAuthAndCsrf = async (config) => {
  const token = localStorage.getItem("jwtToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const method = (config.method || "get").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    config.headers["X-CSRF-Token"] = await getCsrfToken();
  }

  return config;
};

httpService.interceptors.request.use(attachAuthAndCsrf, (error) =>
  Promise.reject(error)
);
httpServiceInterceptor.interceptors.request.use(attachAuthAndCsrf, (error) =>
  Promise.reject(error)
);

export default httpService;
export { httpServiceInterceptor };
