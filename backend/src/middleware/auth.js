import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

/** Lejon vetëm kërkesat me token të vlefshëm: header "Authorization: Bearer <token>" */
export async function requireAuth(req, _res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Ju lutem kyçuni për të vazhduar.");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "Sesioni ka skaduar. Ju lutem kyçuni përsëri.");
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, "Llogaria nuk ekziston më.");
  req.user = user;
  next();
}

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });