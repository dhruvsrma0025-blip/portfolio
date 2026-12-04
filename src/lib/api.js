const API_BASE = String(import.meta.env.VITE_API_URL || "/api").replace(
  /\/+$/,
  "",
);

// When the frontend and backend live on different domains (Vercel + Render),
// uploaded images are stored on the API domain. Keep the API origin so a path
// like /uploads/photo.jpg can be turned into a full URL for <img> tags.
export const API_ORIGIN = API_BASE === "/api" ? "" : API_BASE.replace(/\/api$/, "");

export function mediaUrl(value, fallback = "") {
  if (!value) return fallback;
  if (
    /^(https?:)?\/\//.test(value) ||
    value.startsWith("data:") ||
    value.startsWith("blob:")
  ) {
    return value;
  }
  if (value.startsWith("/uploads/")) return `${API_ORIGIN}${value}`;
  return value;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const { method = "GET", body, headers = {}, signal } = options;
  const isFormData = body instanceof FormData;
  const isAuthProbe = path === "/auth/me";
  const isLogin = path === "/auth/login";

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(body !== undefined && !isFormData
          ? { "Content-Type": "application/json" }
          : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError(
      "Could not reach the server. Please check your connection and try again.",
      0,
      null,
    );
  }

  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = { error: raw };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !isAuthProbe && !isLogin) {
      window.dispatchEvent(new Event("admin:unauthorized"));
    }
    throw new ApiError(
      data?.error || "The request could not be completed.",
      response.status,
      data,
    );
  }

  return data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    request(path, { ...options, method: "POST", body }),
  put: (path, body, options) =>
    request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) =>
    request(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
  upload: (file) => {
    const form = new FormData();
    form.append("image", file);
    return request("/admin/upload", { method: "POST", body: form });
  },
  // Blog images: only JPG/PNG/WEBP; only the returned link is saved.
  uploadBlogImage: (file) => {
    const form = new FormData();
    form.append("image", file);
    return request("/admin/blogs/upload", { method: "POST", body: form });
  },
};
