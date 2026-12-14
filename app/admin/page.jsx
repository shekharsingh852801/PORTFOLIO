import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminDashboard from "../../components/admin/AdminDashboard";
import {
  ADMIN_COOKIE_NAME,
  getAdminConfiguration,
  verifyAdminSession,
} from "../../lib/backend/admin-auth.mjs";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let configuration;
  try {
    configuration = getAdminConfiguration();
  } catch {
    redirect("/admin/login");
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifyAdminSession(token, configuration.sessionSecret);
  if (!session || session.email !== configuration.email) redirect("/admin/login");

  return <AdminDashboard />;
}
