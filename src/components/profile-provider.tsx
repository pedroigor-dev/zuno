"use client";
import { MediaReview } from "./media-review";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API_URL } from "@/lib/studio-client";
import { useStudioAuth } from "./studio/studio-auth";
import { useExperience } from "./experience-provider";
type AvatarData = { still: string; animated: string | null };
const Profile = createContext<{
  avatar: AvatarData | null;
  setAvatar: (avatar: AvatarData | null) => void;
}>({ avatar: null, setAvatar: () => {} });
export const useProfile = () => useContext(Profile);
export const avatarUrl = (key: string) => `${API_URL}/media/avatars/${encodeURIComponent(key)}`;
export function ProfileProvider({ children }: { children: ReactNode }) {
  const { account } = useStudioAuth();
  const [avatar, setAvatar] = useState<AvatarData | null>(null);
  const user = account?.user?.id;
  useEffect(() => {
    setAvatar(null);
    if (!user || user.startsWith("guest:")) return;
    const controller = new AbortController();
    fetch(`${API_URL}/profile/me`, { credentials: "include", signal: controller.signal })
      .then(async (r) => {
        if (r.ok) setAvatar((await r.json()).avatar);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user]);
  return <Profile.Provider value={{ avatar, setAvatar }}>{children}</Profile.Provider>;
}
export function ProfilePhoto() {
  const { avatar, setAvatar } = useProfile();
  const { account } = useStudioAuth();
  const { reducedMotion, effects } = useExperience();
  const [file, setFile] = useState<File>();
  const [previewAnimation, setPreviewAnimation] = useState(false);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function save(file?: File) {
    if (file && file.size > 5 * 1024 * 1024) {
      setNotice("Escolha um arquivo de até 5 MB.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/profile/avatar`, {
        method: file ? "POST" : "DELETE",
        credentials: "include",
        ...(file ? { body: file, headers: { "Content-Type": "application/octet-stream" } } : {}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Não foi possível salvar a foto.");
      setAvatar(result.avatar);
      setNotice(file ? "Foto salva na sua conta." : "Foto removida da sua conta.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset className="profile-photo">
      <legend>Foto de perfil</legend>
      {file && (
        <MediaReview
          kind="avatar"
          file={file}
          name=""
          cancel={() => setFile(undefined)}
          apply={() => {
            setFile(undefined);
            void save(file);
          }}
        />
      )}
      <div className="profile-photo-row">
        {avatar ? (
          <img
            src={avatarUrl(
              previewAnimation && !reducedMotion && effects !== "minimal"
                ? avatar.animated || avatar.still
                : avatar.still,
            )}
            onMouseEnter={() => setPreviewAnimation(true)}
            onMouseLeave={() => setPreviewAnimation(false)}
            width="72"
            height="72"
            alt="Sua foto de perfil"
          />
        ) : (
          <span className="profile-photo-placeholder">
            {account?.user?.name.slice(0, 2).toUpperCase() || "ZU"}
          </span>
        )}
        <div>
          <label className="photo-upload-label">
            {busy ? "Processando…" : "Alterar foto ou GIF"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              disabled={busy || !account?.user}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) setFile(file);
              }}
            />
          </label>
          {avatar && (
            <button type="button" disabled={busy} onClick={() => void save()}>
              Remover foto
            </button>
          )}
        </div>
      </div>
      <small>
        {account?.user
          ? "PNG, JPEG, WebP ou GIF · até 5 MB e 60 quadros. Ao aplicar, a foto é salva na sua conta e pode ser vista por quem tiver seu link."
          : "Entre na sua conta pelo Studio para adicionar uma foto."}
      </small>
      {notice && <p role="status">{notice}</p>}
    </fieldset>
  );
}
