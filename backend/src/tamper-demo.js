/**
 * Demo: simulon dikë që e ndryshon fshehurazi kilometrazhin e Golf-it në databazë.
 *   node src/tamper-demo.js          → e ul km-in 139.850 → 99.850  (paneli Compellio del 🔴)
 *   node src/tamper-demo.js restore  → e kthen 99.850 → 139.850      (paneli del prapë 🟢)
 */
import "dotenv/config";
import mongoose from "mongoose";

const VIN = "WVWZZZAUZHW123456";
const restore = process.argv[2] === "restore";
const [from, to] = restore ? [99850, 139850] : [139850, 99850];

await mongoose.connect(process.env.MONGODB_URI);
// Ndryshim direkt në databazë (pa kaluar nga aplikacioni) – updatedAt nuk ndryshon, si një manipulim i fshehtë
const r = await mongoose.connection.db
  .collection("products")
  .updateOne({ code: VIN, "events.mileage": from }, { $set: { "events.$.mileage": to } });

console.log(
  r.modifiedCount
    ? `${restore ? "↩️  U kthye" : "🕵️  U ndryshua fshehurazi"} kilometrazhi i Golf-it: ${from} → ${to} km`
    : "⚠️  Nuk u gjet ngjarja me këtë kilometrazh."
);
await mongoose.disconnect();