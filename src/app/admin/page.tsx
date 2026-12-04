import type { Metadata } from "next";
import type { AdminSession } from "@/lib/contracts";
import { getAdminSessionFromCookies } from "@/lib/db/auth";
import { AdminApp } from "@/components/admin/AdminApp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catalog Admin — Case & Pillow",
  description:
    "Manage inserts, interchangeable pillow covers, explicit fit rules, seasonal collections, and demo orders.",
};

export default async function AdminPage() {
  let initialSession: AdminSession = { authenticated: false, user: null };
  try {
    initialSession = await getAdminSessionFromCookies();
  } catch {
    initialSession = { authenticated: false, user: null };
  }

  return <AdminApp initialSession={initialSession} />;
}
