import { users } from "../repositories/users.js";
import { sessions } from "../repositories/sessions.js";
import { hashPassword, matches, randomToken, tokenHash } from "../utils/password.js";
import { AppError } from "../utils/errors.js";

export const lifetime = 7 * 24 * 60 * 60 * 1000;
const publicUser = ({ _id, name, email }) => ({ id: _id.toHexString(), name, email });

export function authService(db) {
  const accounts = users(db);
  const store = sessions(db);
  return {
    async register({ name, email, password }) {
      const credentials = await hashPassword(password);
      const now = new Date();
      return publicUser(await accounts.create({ name, email, ...credentials, createdAt: now, updatedAt: now }));
    },
    async login({ email, password }, previous) {
      const user = await accounts.byEmail(email);
      if (!(await matches(password, user))) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
      }
      const token = randomToken();
      const csrfToken = randomToken();
      if (previous) await store.revoke(tokenHash(previous));
      await store.create({ tokenHash: tokenHash(token), userId: user._id, csrfToken,
        createdAt: new Date(), expiresAt: new Date(Date.now() + lifetime) });
      return { token, data: { user: publicUser(user), csrfToken } };
    },
    async authenticate(token) {
      if (!token) throw new AppError(401, "AUTH_REQUIRED", "Sign in to continue.");
      const session = await store.active(tokenHash(token));
      const user = session && await accounts.byId(session.userId);
      if (!user) throw new AppError(401, "SESSION_EXPIRED", "Session expired. Sign in again.");
      return { userId: user._id, user: publicUser(user), csrfToken: session.csrfToken };
    },
    logout: token => store.revoke(tokenHash(token)),
  };
}
