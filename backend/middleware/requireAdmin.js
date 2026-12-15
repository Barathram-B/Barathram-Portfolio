// Protects write operations (create/update/delete) with a simple secret key.
// The key must be sent as a header:  x-admin-key: <your ADMIN_KEY from .env>
export default function requireAdmin(req, res, next) {
  const key = req.headers["x-admin-key"];

  if (!key || key !== process.env.ADMIN_KEY) {
    return res.status(401).json({ message: "Unauthorized: invalid or missing admin key" });
  }

  next();
}
