"use client";
import { useExperience } from "./experience-provider";
import EmojiPicker, { Categories } from "emoji-picker-react";
import { CommunityImage } from "./community-media";
import type { CommunityAsset } from "@/lib/model";
export default function CommunityEmojiPicker({
  emojis,
  onPick,
}: {
  emojis: CommunityAsset[];
  onPick: (text: string) => void;
}) {
  const { appearance } = useExperience();
  return (
    <div className="community-emoji-popover">
      {emojis.length > 0 && (
        <div className="community-custom-emojis" aria-label="Emojis da comunidade">
          {emojis.map((e) => (
            <button
              type="button"
              key={e.id}
              aria-label={`Inserir :${e.name}:`}
              title={e.name}
              onClick={() => onPick(`:${e.name}:`)}
            >
              <CommunityImage asset={e} alt={e.name} />
            </button>
          ))}
        </div>
      )}
      <EmojiPicker
        categories={[
          { category: Categories.SUGGESTED, name: "Recentes" },
          { category: Categories.SMILEYS_PEOPLE, name: "Expressões e pessoas" },
          { category: Categories.ANIMALS_NATURE, name: "Animais e natureza" },
          { category: Categories.FOOD_DRINK, name: "Comidas e bebidas" },
          { category: Categories.TRAVEL_PLACES, name: "Viagens e lugares" },
          { category: Categories.ACTIVITIES, name: "Atividades" },
          { category: Categories.OBJECTS, name: "Objetos" },
          { category: Categories.SYMBOLS, name: "Símbolos" },
          { category: Categories.FLAGS, name: "Bandeiras" },
        ]}
        labels={{
          searchLabel: "Buscar emoji",
          searchPlaceholder: "Buscar emoji (nome em inglês)",
          searchClear: "Limpar busca",
          categoryNavigation: "Categorias de emoji",
          searchResultsNone: "Nenhum emoji encontrado",
          searchResultsOne: "1 emoji encontrado",
          searchResultsMany: "%n emojis encontrados",
          loading: "Carregando emojis…",
          skinToneNeutral: "Tom padrão",
          skinToneLight: "Tom claro",
          skinToneMediumLight: "Tom médio claro",
          skinToneMedium: "Tom médio",
          skinToneMediumDark: "Tom médio escuro",
          skinToneDark: "Tom escuro",
        }}
        emojiStyle="native"
        theme={appearance}
        width="100%"
        height={350}
        lazyLoadEmojis
        searchPlaceHolder="Buscar emoji"
        previewConfig={{ showPreview: false }}
        onEmojiClick={(e) => onPick(e.emoji)}
      />
    </div>
  );
}
