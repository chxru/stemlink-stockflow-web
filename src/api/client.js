import axios from "axios";

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:4000"}/api`,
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
