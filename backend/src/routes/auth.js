import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { HttpError } from "../utils/HttpError.js";
import { firstError, hasErrors, str, validateRegister } from "../utils/validate.js";

const router = Router();

// POST /api/auth/register  { firstName, lastName, email, password } → { token, user }
router.post("/register", async (req, res) => {
  const b = req.body ?? {};
  const values = { firstName: str(b.firstName), lastName: str(b.lastName), email: str(b.email), password: str(b.password) };
  const errors = validateRegister(values);
  if (hasErrors(errors)) throw new HttpError(422, firstError(errors), errors);

  const email = values.email.trim().toLowerCase();
  if (await User.exists({ email })) throw new HttpError(409, "Ekziston tashmë një llogari me këtë email.");

  const user = await User.create({
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email,
    passwordHash: await bcrypt.hash(values.password, 10),
  });
  res.status(201).json({ token: signToken(user), user });
});

// POST /api/auth/login  { email, password } → { token, user }
router.post("/login", async (req, res) => {
  const email = str(req.body?.email).trim().toLowerCase();
  const password = str(req.body?.password);
  if (!email || !password) throw new HttpError(400, "Email-i dhe fjalëkalimi janë të detyrueshëm.");

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Email-i ose fjalëkalimi është i pasaktë.");
  }
  res.json({ token: signToken(user), user });
});

// GET /api/auth/me → { user }
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;