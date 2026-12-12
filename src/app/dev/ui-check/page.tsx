import { notFound } from "next/navigation";
import { UiCheck } from "./ui-check";

export const dynamic = "force-dynamic";
export default function UiCheckPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <UiCheck />;
}
