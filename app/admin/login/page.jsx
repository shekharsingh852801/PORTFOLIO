import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminLogin from "../../../components/admin/AdminLogin";
import {
  ADMIN_COOKIE_NAME,
  getAdminConfiguration,
  verifyAdminSession,
} from "../../../lib/backend/admin-auth.mjs";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  try {
    const configuration = getAdminConfiguration();
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const session = verifyAdminSession(token, configuration.sessionSecret);
    if (session?.email === configuration.email) redirect("/admin");
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
  }

  return <AdminLogin />;
}
