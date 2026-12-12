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

export async function uploadCommunityMedia(id: string, kind: string, file: File, name = file.name) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Use uma imagem de até 5 MB.");
  const response = await fetch(
    `${API_URL}/communities/${encodeURIComponent(id)}/upload/${kind}?name=${encodeURIComponent(name)}`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/octet-stream" },
      body: file,
      signal: AbortSignal.timeout(30000),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Falha ao enviar imagem.");
  return result as import("./model").CommunityAsset;
}
