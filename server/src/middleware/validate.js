import { allowFields, field } from "../utils/validate.js";
import { normalizeEmail } from "../utils/normalize.js";

export function credentials(register) {
  return (req, res, next) => {
    const keys = ["email", "password"];
    if (register) keys.push("name");
    allowFields(req.body, keys);
    req.credentials = {
      email: normalizeEmail(req.body),
      password: field(req.body, "password", register ? 12 : 1, false),
    };
    if (register) req.credentials.name = field(req.body, "name");
    next();
  };
}
