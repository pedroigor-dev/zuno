import { notFound } from "next/navigation";
import { CommunityCheck } from "./community-check";
export default function Page() {
  if (process.env.NODE_ENV !== "development" || process.env.ZUNO_BROWSER_QA !== "true") notFound();
  return <CommunityCheck />;
}
