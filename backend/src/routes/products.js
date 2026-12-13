import { Router } from "express";
import Product from "../models/Product.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../utils/HttpError.js";
import { firstError, hasErrors, normalizeCode, str, todayStr, validateEvent, validateProduct } from "../utils/validate.js";
import { anchorProduct } from "../services/compellio.js";

const router = Router();
router.use(requireAuth); // të gjitha rrugët këtu kërkojnë kyçje

/**
 * Ruan gjendjen e veturës në Compellio Registry (version i ri i TAR-it).
 * Përdorim updateOne pa "timestamps" që updatedAt të mos ndryshojë – kështu e dallojmë ndryshimin e fshehtë.
 */
export async function anchorAndSave(product) {
  const compellio = await anchorProduct(product);
  await Product.updateOne({ _id: product._id }, { $set: { compellio } }, { timestamps: false });
  product.compellio = compellio;
  return product;
}

/** Si më lart, por nëse Registry-ja s'është e arritshme, vetura ruhet prapë dhe kthehet një paralajmërim */
async function tryAnchor(product) {
  try {
    await anchorAndSave(product);
    return null;
  } catch (err) {
    console.warn("⚠️ Compellio:", err.message);
    return err.message;
  }
}

const withWarning = (product, warning) => ({ ...product.toJSON(), ...(warning ? { compellioWarning: warning } : {}) });

export async function findByCode(code) {
  const product = await Product.findOne({ code: normalizeCode(code) });
  if (!product) throw new HttpError(404, `Asnjë automjet nuk është regjistruar me VIN-in “${code}”.`);
  return product;
}

// GET /api/products → lista e veturave (më të fundit të parat)
router.get("/", async (_req, res) => {
  const products = await Product.find().sort({ updatedAt: -1 });
  res.json(products);
});

// GET /api/products/:code → një veturë
router.get("/:code", async (req, res) => {
  res.json(await findByCode(req.params.code));
});

// POST /api/products → regjistron veturë të re
router.post("/", async (req, res) => {
  const b = req.body ?? {};
  const values = {
    category: str(b.category) || "car",
    brand: str(b.brand),
    model: str(b.model),
    year: str(b.year),
    code: str(b.code),
    origin: str(b.origin),
    condition: str(b.condition),
    fuel: str(b.fuel),
    engine: str(b.engine),
    color: str(b.color),
    mileage: str(b.mileage),
    note: str(b.note),
  };
  const errors = validateProduct(values);
  if (hasErrors(errors)) throw new HttpError(422, firstError(errors), errors);

  const code = normalizeCode(values.code);
  if (await Product.exists({ code })) throw new HttpError(409, "Ky VIN është regjistruar tashmë.");

  const year = Number(values.year);
  const mileage = values.mileage.trim() !== "" ? Number(values.mileage) : null;
  const now = new Date();
  const madeAt = new Date(Date.UTC(year, 0, 15, 10));

  const events = [
    {
      type: "manufactured",
      at: madeAt > now ? now : madeAt,
      location: values.origin.trim(),
      note: values.note.trim(),
      by: req.user.email,
    },
  ];
  if (mileage !== null) {
    events.push({
      type: "inspection",
      at: now,
      location: "Regjistrimi në TrueTag",
      note: "Leximi i kilometrazhit gjatë regjistrimit",
      mileage,
      by: req.user.email,
    });
  }

  const product = await Product.create({
    category: "car",
    brand: values.brand.trim(),
    model: values.model.trim(),
    year,
    code,
    origin: values.origin.trim(),
    condition: values.condition,
    fuel: values.fuel,
    engine: values.engine.trim(),
    color: values.color.trim(),
    createdBy: req.user.email,
    events,
  });
  const warning = await tryAnchor(product); // pasaporta krijohet edhe në Compellio Registry
  res.status(201).json(withWarning(product, warning));
});

// POST /api/products/:code/events → shton ngjarje në historik
router.post("/:code/events", async (req, res) => {
  const product = await findByCode(req.params.code);
  const b = req.body ?? {};
  const values = {
    type: str(b.type),
    date: str(b.date),
    location: str(b.location),
    mileage: str(b.mileage),
    severity: str(b.severity),
    note: str(b.note),
  };
  const errors = validateEvent(values, product.toObject());
  if (hasErrors(errors)) throw new HttpError(422, firstError(errors), errors);

  const hasMileage = values.type !== "flagged" && values.mileage.trim() !== "";
  product.events.push({
    type: values.type,
    at: values.date === todayStr() ? new Date() : new Date(`${values.date}T12:00:00Z`),
    location: values.location.trim(),
    note: values.note.trim(),
    ...(hasMileage ? { mileage: Number(values.mileage) } : {}),
    ...(values.type === "accident" ? { severity: values.severity } : {}),
    by: req.user.email,
  });
  await product.save(); // statusi rillogaritet automatikisht
  const warning = await tryAnchor(product); // çdo ngjarje = version i ri në Compellio Registry
  res.status(201).json(withWarning(product, warning));
});

// POST /api/products/:code/compellio → ruan (ose ripërpiqet të ruajë) veturën në Compellio Registry
router.post("/:code/compellio", async (req, res) => {
  const product = await findByCode(req.params.code);
  await anchorAndSave(product);
  res.status(201).json(product);
});

export default router;