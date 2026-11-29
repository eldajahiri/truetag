import { HttpError } from "../utils/HttpError.js";

export function notFound(req, res) {
  res.status(404).json({ message: `Rruga ${req.method} ${req.originalUrl} nuk ekziston.` });
}

/** Çdo gabim kthehet si { message } në shqip – frontend-i e shfaq direkt */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Të dhënat e dërguara nuk janë JSON i vlefshëm." });
  }
  if (err?.code === 11000) {
    const msg = err.keyPattern?.email
      ? "Ekziston tashmë një llogari me këtë email."
      : "Ky VIN / numër serik është regjistruar tashmë.";
    return res.status(409).json({ message: msg });
  }
  if (err?.name === "ValidationError") {
    return res.status(422).json({ message: "Disa fusha nuk janë plotësuar saktë." });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ message: "Identifikues i pavlefshëm." });
  }
  console.error("❌ Gabim i papritur:", err);
  res.status(500).json({ message: "Gabim në server. Provoni përsëri më vonë." });
}