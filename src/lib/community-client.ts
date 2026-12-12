import { API_URL } from "./studio-client";
export async function communityRequest<T = any>(
  path = "",
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch(`${API_URL}/communities${path}`, {
    method,
    credentials: "include",
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(body.message || "Não foi possível sincronizar. Tente novamente.");
  return body;
}
