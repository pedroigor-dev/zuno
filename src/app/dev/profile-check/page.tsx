import { notFound } from "next/navigation";
import { ProfileCheck } from "./profile-check";
export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.NODE_ENV !== "development" || process.env.ZUNO_BROWSER_QA !== "true") notFound();
  return <ProfileCheck />;
}
