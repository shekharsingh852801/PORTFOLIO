import { getAdminConfiguration, getRequestAdminSession } from "./admin-auth.mjs";

export function requireAdmin(request) {
  let configuration;
  try {
    configuration = getAdminConfiguration();
  } catch (error) {
    return { ok: false, status: 503, message: error.message, cause: error };
  }

  const session = getRequestAdminSession(request, configuration.sessionSecret);
  if (!session || session.email !== configuration.email) {
    return { ok: false, status: 401, message: "Admin authentication required." };
  }
  return { ok: true, configuration, session };
}
