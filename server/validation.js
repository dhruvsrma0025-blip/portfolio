export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function fail(status, message) {
  throw new HttpError(status, message);
}

export function text(value, label, options = {}) {
  const { required = false, min = 0, max = 500 } = options;
  const out = value === undefined || value === null ? "" : String(value).trim();

  if (required && !out) {
    fail(400, `${label} is required.`);
  }
  if (out && out.length < min) {
    fail(400, `${label} must be at least ${min} characters.`);
  }
  if (out.length > max) {
    fail(400, `${label} must be ${max} characters or fewer.`);
  }
  return out;
}

export function email(value, label = "Email", options = {}) {
  const out = text(value, label, { ...options, required: true, max: 160 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out)) {
    fail(400, `${label} must be a valid email address.`);
  }
  return out;
}

export function url(value, label, options = {}) {
  const { required = false, allowMailto = false } = options;
  const out = text(value, label, { required, max: 1000 });
  if (!out) return "";

  if (allowMailto && out.toLowerCase().startsWith("mailto:")) {
    const address = out.slice(7).split("?")[0].trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address)) {
      fail(400, `${label} must contain a valid email address.`);
    }
    return out;
  }

  let parsed;
  try {
    parsed = new URL(out);
  } catch {
    fail(400, `${label} must be a valid URL.`);
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    fail(400, `${label} must start with http:// or https://.`);
  }
  return out;
}

export function imagePath(value, label) {
  const out = text(value, label, { max: 1000 });
  if (!out) return "";

  if (
    out.startsWith("/") &&
    !out.startsWith("//") &&
    !out.includes("..") &&
    !out.includes("\\")
  ) {
    return out;
  }
  return url(out, label);
}

export function integer(value, label, options = {}) {
  const { min = 0, max = 100, required = true, fallback = 0 } = options;
  if (value === undefined || value === null || value === "") {
    if (required) fail(400, `${label} is required.`);
    return fallback;
  }
  const number = Number(value);
  if (!Number.isFinite(number) || !Number.isInteger(number)) {
    fail(400, `${label} must be a whole number.`);
  }
  if (number < min || number > max) {
    fail(400, `${label} must be between ${min} and ${max}.`);
  }
  return number;
}

export function year(value, label) {
  const out = text(value, label, { max: 4 });
  if (!out) return "";
  if (!/^\d{4}$/.test(out)) {
    fail(400, `${label} must be a 4-digit year.`);
  }
  return out;
}

export function boolean(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

export function stringArray(value, label, options = {}) {
  const { maxItems = 20, maxLength = 80 } = options;
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    fail(400, `${label} must be a list.`);
  }
  if (value.length > maxItems) {
    fail(400, `${label} can contain at most ${maxItems} items.`);
  }
  return value
    .map((item) => text(item, label, { max: maxLength }))
    .filter(Boolean);
}

export function oneOf(value, allowed, label) {
  const out = text(value, label, { required: true, max: 40 });
  if (!allowed.includes(out)) {
    fail(400, `${label} is not a supported value.`);
  }
  return out;
}

export function parseId(value, label = "Record") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    fail(400, `${label} is invalid.`);
  }
  return id;
}
