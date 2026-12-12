"use client";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { useExperience } from "@/components/experience-provider";
import { useState } from "react";
const modes = {
  TypeScript: javascript({ typescript: true }),
  JavaScript: javascript(),
  Python: python(),
};
type Language = keyof typeof modes;
export default function Editor() {
  const [language, setLanguage] = useState<Language>("TypeScript");
  const [value, setValue] = useState("");
  const { appearance } = useExperience();
  function download() {
    const file = document.createElement("a");
    file.href = URL.createObjectURL(new Blob([value], { type: "text/plain" }));
    file.download = "zuno." + { TypeScript: "ts", JavaScript: "js", Python: "py" }[language];
    file.click();
    setTimeout(() => URL.revokeObjectURL(file.href), 1000);
  }
  return (
    <div className="guest-editor">
      <div>
        <select
          aria-label="Linguagem"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
        >
          {Object.keys(modes).map((lang) => (
            <option key={lang}>{lang}</option>
          ))}
        </select>
        <button disabled={!value} onClick={download}>
          Baixar código
        </button>
      </div>
      <CodeMirror
        value={value}
        onChange={setValue}
        extensions={[modes[language]]}
        height="100%"
        theme={appearance}
        placeholder="Escreva seu código aqui…"
      />
      <small>Para executar código no servidor, entre com uma conta.</small>
    </div>
  );
}
