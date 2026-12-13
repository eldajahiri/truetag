/**
 * Mbush databazën me të dhëna demo: llogaria admin + 10 vetura.
 * Ekzekutohet me: npm run seed
 * Kujdes: i fshin të gjitha automjetet ekzistuese (përdoruesit mbeten).
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Product from "./models/Product.js";
import { DEMO_VEHICLES } from "./data/demoVehicles.js";
import { anchorAndSave } from "./routes/products.js";

const BY = "admin@truetag.com";

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  // Llogaria admin (krijohet vetëm nëse s'ekziston)
  if (!(await User.exists({ email: BY }))) {
    await User.create({
      firstName: "Admin",
      lastName: "TrueTag",
      email: BY,
      passwordHash: await bcrypt.hash("Truetag123", 10),
      role: "admin",
    });
    console.log("👤 U krijua llogaria admin@truetag.com / Truetag123");
  }

  await Product.deleteMany({});
  let compellioOk = true;
  for (const { events, ...info } of DEMO_VEHICLES) {
    const p = await Product.create({
      ...info,
      category: "car",
      createdBy: BY,
      events: events.map(([type, date, location, note = "", extra = {}]) => ({
        type,
        at: new Date(`${date}T10:00:00Z`),
        location,
        note,
        ...extra,
        by: BY,
      })),
    });
    console.log(`🚗 ${p.brand} ${p.model} (${p.code}) → ${p.status}`);

    // Çdo veturë regjistrohet edhe si TAR në Compellio Registry (nëse Docker-i është nisur)
    if (compellioOk) {
      try {
        await anchorAndSave(p);
        console.log(`   🔗 Compellio TAR: ${p.compellio.tarId}`);
      } catch (err) {
        compellioOk = false;
        console.warn(`   ⚠️ Compellio u anashkalua: ${err.message}`);
      }
    }
  }

  console.log(`✅ U shtuan ${DEMO_VEHICLES.length} vetura demo.`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("❌ Seed dështoi:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});