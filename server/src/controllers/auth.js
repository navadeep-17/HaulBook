import { lifetime } from "../services/auth.js";
import { cookieName, readToken } from "../middleware/auth.js";

export function authController(service, secure) {
  const cookie = { httpOnly: true, sameSite: "lax", secure, path: "/" };
  return {
    async register(req, res) {
      res.status(201).json({ data: await service.register(req.credentials) });
    },
    async login(req, res) {
      const { token, data } = await service.login(req.credentials, readToken(req));
      res.cookie(cookieName, token, { ...cookie, maxAge: lifetime }).json({ data });
    },
    me(req, res) {
      const { user, csrfToken } = req.auth;
      res.json({ data: { user, csrfToken } });
    },
    async logout(req, res) {
      await service.logout(readToken(req));
      res.clearCookie(cookieName, cookie).status(204).end();
    },
  };
}
