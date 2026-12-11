import { readFile, writeFile } from "node:fs/promises";
const source = new URL("../../zuno-backend/src/contracts/studio.ts", import.meta.url);
const target = new URL("../shared/studio.ts", import.meta.url);
const normalized = (value) => value.replaceAll("\r\n", "\n");
const contract = normalized(await readFile(source, "utf8"));
if (process.argv.includes("--check")) {
  if (contract !== normalized(await readFile(target, "utf8"))) {
    throw new Error("Contrato diferente da API. Execute npm run contract:sync e revise a mudança.");
  }
  console.log("Contrato sincronizado com o checkout do backend.");
} else {
  await writeFile(target, contract);
  console.log("Contrato copiado. Revise, teste e versione a mudança nos dois repositórios.");
}
