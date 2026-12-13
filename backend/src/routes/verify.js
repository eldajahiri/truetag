import { Router } from "express";
import { findByCode } from "./products.js";
import { listVersions, verifyProduct } from "../services/compellio.js";

const router = Router();

// GET /api/verify/:code → publik (pa kyçje), p.sh. kur klienti skanon QR-në.
// Nuk i tregojmë email-et e përdoruesve që e kanë regjistruar.
router.get("/:code", async (req, res) => {
  const product = (await findByCode(req.params.code)).toJSON();
  delete product.createdBy;
  product.events = product.events.map(({ by: _by, ...e }) => e);
  res.json(product);
});

// GET /api/verify/:code/compellio → publik: krahason databazën, Compellio Registry dhe blockchain-in
router.get("/:code/compellio", async (req, res) => {
  const product = await findByCode(req.params.code);
  res.json(await verifyProduct(product));
});

// GET /api/verify/:code/compellio/versions → publik: të gjitha versionet e pasaportës në Registry + blockchain
router.get("/:code/compellio/versions", async (req, res) => {
  const product = await findByCode(req.params.code);
  res.json(await listVersions(product));
});

export default router;