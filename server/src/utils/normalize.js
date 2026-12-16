import { invalid, field } from "./validate.js";

export function normalizeEmail(body) {
  const email = field(body, "email").toLowerCase();
  const [local, domain, extra] = email.split("@");
  if (extra !== undefined || !local || local.length > 64 || !domain?.includes(".") ||
      !/^[a-z0-9_+%'!-]+(\.[a-z0-9_+%'!-]+)*$/.test(local) ||
      domain.split(".").some(part => !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) {
    invalid({ email: "Enter a valid email address." });
  }
  return email;
}
