const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const NAME_CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

export function validateContactSubmission(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const website = typeof payload.website === "string" ? payload.website.trim() : "";

  if (
    name.length === 0 ||
    name.length > 100 ||
    NAME_CONTROL_CHARACTERS.test(name) ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email) ||
    message.length === 0 ||
    message.length > 5000 ||
    CONTROL_CHARACTERS.test(message)
  ) {
    return null;
  }

  return { name, email, message, website };
}