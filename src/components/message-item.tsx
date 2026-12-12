"use client";
import { motion } from "motion/react";
import { Copy, Reply, Settings2, Smile, Trash2 } from "lucide-react";
import { Avatar } from "./avatar";
import { ParticipantAvatar } from "./participant-avatar";
import { CommunityImage, CommunityText } from "./community-media";
import type { CommunityAsset, Message } from "@/lib/model";
type Props = {
  message: Message;
  emojis?: CommunityAsset[];
  canModerate?: boolean;
  highlighted: boolean;
  onReact: (id: string, emoji: string) => void;
  onCopy: (content: string) => void;
  onReply: (message: Message) => void;
  onEdit: (message: Message) => void;
  onDelete: (id: string) => void;
};
export function MessageItem({
  message,
  emojis,
  canModerate,
  highlighted,
  onReact,
  onCopy,
  onReply,
  onEdit,
  onDelete,
}: Props) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}

      id={message.id}
      className={`message ${message.own ? "own-message" : ""} ${highlighted ? "highlighted" : ""}`}
    >
      {message.userId ? (
        <ParticipantAvatar name={message.author} avatar={message.profileAvatar} />
      ) : (
        <Avatar index={message.avatar} />
      )}
      <div className="message-body">
        <div className="message-meta">
          <strong>{message.author}</strong>
          {message.own && <span className="you-tag">você</span>}
          <time
            dateTime={message.createdAt}
            title={
              message.createdAt ? new Date(message.createdAt).toLocaleString("pt-BR") : undefined
            }
          >
            {message.createdAt
              ? new Date(message.createdAt).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : message.time}
          </time>
        </div>
        {message.reply && (
          <div className="reply-preview">
            <Reply size={13} />
            {message.reply}
          </div>
        )}
        <p>
          <CommunityText text={message.content} emojis={emojis} />
        </p>
        {message.attachment && (
          <div className="community-chat-attachment">
            <CommunityImage
              asset={message.attachment}
              alt={`Imagem de ${message.author}: ${message.attachment.name}`}
              className="message-image"
            />
            {message.attachment.animated && <small>GIF · passe o mouse ou toque para animar</small>}
          </div>
        )}
        {message.image && (
          <a href={message.image} target="_blank" rel="noreferrer" className="message-image-link">
            <img
              src={message.image}
              alt={`Imagem enviada por ${message.author}`}
              className="message-image"
            />
          </a>
        )}
        {Object.keys(message.reactions).length > 0 && (
          <div className="reactions">
            {Object.entries(message.reactions).map(([emoji, reaction]) => (
              <button
                key={emoji}
                className={reaction.selected ? "selected" : ""}
                onClick={() => onReact(message.id, emoji)}
                aria-label={`Reagir ${emoji}, ${reaction.count} reações`}
                aria-pressed={reaction.selected}
              >
                {emoji}
                <span>{reaction.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="message-toolbar">
        <button
          title="Curtir"
          aria-label={`Curtir mensagem de ${message.author}`}
          onClick={() => onReact(message.id, "💜")}
        >
          <Smile size={16} />
        </button>
        <button
          title="Responder"
          aria-label={`Responder a ${message.author}`}
          onClick={() => onReply(message)}
        >
          <Reply size={16} />
        </button>
        <button title="Copiar" aria-label="Copiar mensagem" onClick={() => onCopy(message.content)}>
          <Copy size={15} />
        </button>
        {!message.own && canModerate && (
          <button
            title="Moderar mensagem"
            aria-label="Excluir mensagem como moderador"
            onClick={() => onDelete(message.id)}
          >
            <Trash2 size={15} />
          </button>
        )}
        {message.own && (
          <>
            <button title="Editar" aria-label="Editar mensagem" onClick={() => onEdit(message)}>
              <Settings2 size={15} />
            </button>
            <button
              title="Excluir"
              aria-label="Excluir mensagem"
              onClick={() => onDelete(message.id)}
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
    </motion.article>
  );
}
