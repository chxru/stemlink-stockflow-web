import axios from "axios";

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:4000"}/api`,
});

// Send the Clerk session token with every request, so the API knows who is
// calling. The API is on another origin, so the browser won't send Clerk's
// cookie there: the token goes in the Authorization header instead.
// Hooks like useAuth() only work inside components, so this uses the Clerk
// instance that <ClerkProvider> puts on window. getToken() returns a fresh
// token (Clerk refreshes it in the background), or null when signed out.
api.interceptors.request.use(async (config) => {
  const token = await window.Clerk?.session?.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The API sends `{ error: "message" }`, or `{ error: [zod issues] }` for bad input.
export function getErrorMessage(error, fallback = "Something went wrong. Check that the API server is running.") {
  const body = error?.response?.data?.error;
  if (typeof body === "string") return body;
  if (Array.isArray(body) && body.length > 0) {
    return body.map((issue) => issue.message).join(", ");
  }
  return fallback;
}
