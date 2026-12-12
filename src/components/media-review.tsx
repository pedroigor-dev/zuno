"use client";
import { useState, useEffect } from "react";
import { Modal } from "./modal";
import { useExperience } from "./experience-provider";
export function MediaReview({
  file,
  kind,
  name,
  cancel,
  apply,
}: {
  file: File;
  kind: "icon" | "banner" | "avatar" | "emoji";
  name: string;
  cancel: () => void;
  apply: () => void;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const { reducedMotion, effects } = useExperience();
  useEffect(() => {
    if (!file.size || file.size > 5242880 || !/^image\/(gif|jpeg|webp|png)$/.test(file.type)) {
      setError("Escolha um PNG, JPEG, WebP ou GIF de até 5 MB.");
      return;
    }
    const source = URL.createObjectURL(file);
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      if (img.naturalWidth > 4096 || img.naturalHeight > 4096) {
        setError("A imagem deve ter até 4096 px de cada lado.");
        return;
      }
      if (reducedMotion || effects === "minimal") {
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, 960 / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setUrl(canvas.toDataURL());
      } else setUrl(source);
      setReady(true);
    };
    img.onerror = () => {
      if (active) setError("Não foi possível abrir esta imagem. Escolha outro arquivo.");
    };
    img.src = source;
    return () => {
      active = false;
      URL.revokeObjectURL(source);
    };
  }, [file, effects, reducedMotion]);
  return (
    <Modal
      title={
        {
          icon: "Ícone da comunidade",
          banner: "Capa da comunidade",
          avatar: "Foto de perfil",
          emoji: "Novo emoji",
        }[kind]
      }
      onClose={cancel}
    >
      <div className="media-review">
        {error ? (
          <p role="alert">{error}</p>
        ) : url ? (
          <div className={"review-" + kind}>
            <img src={url} alt="Prévia do arquivo" />
            {kind === "banner" && <strong>{name}</strong>}
          </div>
        ) : (
          <p role="status">Preparando prévia…</p>
        )}
        <small>
          {file.name} · {Math.ceil(file.size / 1024)} KB
        </small>
        <div className="community-actions-row">
          <button type="button" className="button subtle" onClick={cancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="button primary"
            disabled={!ready || !!error}
            onClick={apply}
          >
            Aplicar imagem
          </button>
        </div>
      </div>
    </Modal>
  );
}
