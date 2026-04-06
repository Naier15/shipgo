export function getApiBaseUrl(): string {
  const raw = process.env.SERVER_URL;
  if (!raw) {
    throw new Error(
      "SERVER_URL is not set. Copy configs/.env.example to configs/.env and set SERVER_URL"
    );
  }
  return raw.replace(/\/$/, "");
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}
