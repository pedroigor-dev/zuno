"use client";
import { Search, X, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export function SettingsNavigation({
  label,
  items,
  active,
  select,
  identity,
  footer,
}: {
  label: string;
  items: { id: string; name: string; Icon: LucideIcon; group: string; keywords?: string }[];
  active: string;
  select: (id: string) => void;
  identity: ReactNode;
  footer?: ReactNode;
}) {
  const [filter, setFilter] = useState("");
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const visible = items.filter((i) =>
    normalize([i.group, i.name, i.keywords].join(" ")).includes(normalize(filter)),
  );
  return (
    <nav aria-label={label} className="preferences-nav settings-links">
      <select
        className="settings-mobile-picker"
        aria-label="Seção de configurações"
        value={active}
        onChange={(e) => select(e.target.value)}
      >
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <div className="settings-identity">{identity}</div>
      <div className="settings-search">
        <Search size={16} />
        <input
          type="search"
          placeholder="Buscar"
          aria-label="Buscar configurações"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (visible.length) select(visible[0].id);
            }
            if (e.key === "Escape" && filter) {
              e.preventDefault();
              setFilter("");
            }
          }}
        />
        {filter && (
          <button type="button" aria-label="Limpar busca" onClick={() => setFilter("")}>
            <X size={16} />
          </button>
        )}
      </div>
      {!visible.length && <small role="status">Nenhuma opção encontrada</small>}
      {visible.map(({ id, name, Icon, group }, index) => (
        <div key={id} className="settings-nav-item">
          {visible[index - 1]?.group !== group && <small>{group}</small>}
          <button
            type="button"
            className={active === id ? "active" : ""}
            aria-current={active === id ? "page" : undefined}
            onClick={() => select(id)}
          >
            <Icon size={18} />
            {name}
          </button>
        </div>
      ))}
      {footer}
    </nav>
  );
}
