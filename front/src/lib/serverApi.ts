import { getApiBaseUrl } from "@/lib/api";

export type ServiceSeoPayload = {
  id: number;
  title: string;
  description: string;
  category?: { title: string };
};

const SEO_REVALIDATE_SECONDS = 3600;

async function fetchJson<T>(path: string): Promise<T | null> {
  const base = getApiBaseUrl();
  if (!base) return null;

  try {
    const response = await fetch(`${base}${path}`, {
      next: { revalidate: SEO_REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchServiceForSeo(
  id: string,
): Promise<ServiceSeoPayload | null> {
  if (!id || id === "0" || !/^\d+$/.test(id)) {
    return null;
  }
  return fetchJson<ServiceSeoPayload>(`/v1/services/${id}`);
}

export async function fetchPublicServiceIds(): Promise<number[]> {
  const base = getApiBaseUrl();
  if (!base) return [];

  const ids: number[] = [];
  const limit = 100;
  let skip = 0;

  try {
    while (true) {
      const batch = await fetchJson<Array<{ id: number }>>(
        `/v1/services?skip=${skip}&limit=${limit}`,
      );
      if (!batch?.length) break;

      for (const service of batch) {
        if (typeof service.id === "number" && service.id > 0) {
          ids.push(service.id);
        }
      }

      if (batch.length < limit) break;
      skip += limit;
    }
  } catch {
    return ids;
  }

  return ids;
}
