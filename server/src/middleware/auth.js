export const cookieName = "haulbook_sid";

export function readToken(req) {
  const value = (req.get("Cookie") || "").split(";").map(s => s.trim())
    .find(s => s.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  return /^[a-f0-9]{64}$/.test(value) ? value : null;
}

export function requireAuth(service) {
  return async (req, res, next) => {
    req.auth = await service.authenticate(readToken(req));
    next();
  };
}
