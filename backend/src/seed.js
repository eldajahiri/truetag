/**
 * Mbush databazën me të dhëna demo: llogaria admin + 6 produkte.
 * Ekzekutohet me: npm run seed
 * Kujdes: i fshin të gjitha produktet ekzistuese (përdoruesit mbeten).
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Product from "./models/Product.js";

const BY = "admin@truetag.com";
const ev = (type, date, location, note = "", extra = {}) => ({
  type,
  at: new Date(`${date}T10:00:00Z`),
  location,
  note,
  ...extra,
  by: BY,
});

const PRODUCTS = [
  {
    info: { category: "car", brand: "Volkswagen", model: "Golf 7", year: 2017, code: "WVWZZZAUZHW123456", origin: "Wolfsburg, Gjermani", condition: "used" },
    events: [
      ev("manufactured", "2017-03-14", "Wolfsburg, Gjermani", "Motor 1.6 TDI, ngjyrë gri"),
      ev("sold", "2017-05-02", "München, Gjermani", "Pronari i parë", { mileage: 15 }),
      ev("service", "2019-04-10", "VW Service München", "Servisi i rregullt – ndërrim vaji dhe filtrash", { mileage: 45200 }),
      ev("accident", "2020-11-21", "München, Gjermani", "Goditje e lehtë në parakolpin e pasmë", { mileage: 61000, severity: "light" }),
      ev("repair", "2020-12-03", "Autoservis Bauer, München", "U ndërrua parakolpi i pasmë", { mileage: 61050 }),
      ev("imported", "2023-04-18", "Dogana Merdare, Kosovë", "Importuar nga Gjermania", { mileage: 118400 }),
      ev("sold", "2023-05-06", "Prishtinë, Kosovë", "Pronari i dytë", { mileage: 118600 }),
      ev("inspection", "2025-06-12", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 139850 }),
      ev("verified", "2025-06-12", "Prishtinë, Kosovë", "Historiku përputhet me librezën e servisit"),
    ],
  },
  {
    info: { category: "car", brand: "BMW", model: "320d", year: 2015, code: "WBA8E11050K123789", origin: "München, Gjermani", condition: "used" },
    events: [
      ev("manufactured", "2015-02-09", "München, Gjermani", "Motor 2.0 dizel"),
      ev("sold", "2015-03-20", "Stuttgart, Gjermani", "Pronari i parë", { mileage: 20 }),
      ev("service", "2018-06-01", "BMW Service Stuttgart", "Servis i madh", { mileage: 98000 }),
      ev("accident", "2019-09-14", "Autostrada A8, Gjermani", "Goditje frontale – u aktivizuan airbag-ët", { mileage: 131200, severity: "severe" }),
      ev("repair", "2019-11-02", "Stuttgart, Gjermani", "Riparim i pjesës së përparme", { mileage: 131250 }),
      ev("inspection", "2021-07-22", "TÜV Stuttgart", "Kontroll teknik", { mileage: 187300 }),
      ev("imported", "2024-03-11", "Dogana Vërmicë, Kosovë", "Importuar nga Gjermania", { mileage: 89500 }),
      ev("sold", "2024-03-30", "Ferizaj, Kosovë", "Pronari i tretë", { mileage: 89700 }),
    ],
  },
  {
    info: { category: "car", brand: "Škoda", model: "Octavia", year: 2026, code: "TMBJJ7NE5R0123456", origin: "Mladá Boleslav, Çeki", condition: "new" },
    events: [
      ev("manufactured", "2026-01-20", "Mladá Boleslav, Çeki"),
      ev("imported", "2026-02-15", "Porti i Durrësit → Prishtinë", "Transport me kamion", { mileage: 12 }),
      ev("sold", "2026-03-04", "Auto Salloni, Prishtinë", "Pronari i parë – garanci 5 vjet", { mileage: 25 }),
      ev("verified", "2026-03-04", "Prishtinë, Kosovë", "Veturë e re nga salloni i autorizuar"),
    ],
  },
  {
    info: { category: "bike", brand: "Trek", model: "Marlin 7", year: 2022, code: "WTU-2022-48213", origin: "Waterloo, SHBA", condition: "used" },
    events: [
      ev("manufactured", "2022-02-10", "Waterloo, SHBA", "Kornizë alumini, madhësia L"),
      ev("sold", "2022-04-15", "Bike Shop, Prishtinë", "Pronari i parë", { mileage: 0 }),
      ev("service", "2023-05-20", "Bike Shop, Prishtinë", "Ndërrim zinxhiri dhe frenash", { mileage: 1200 }),
      ev("accident", "2024-08-03", "Rugovë, Pejë", "Rënie në shteg – korniza pa dëmtime", { mileage: 2600, severity: "light" }),
      ev("sold", "2025-04-12", "Pejë, Kosovë", "Pronari i dytë", { mileage: 3400 }),
    ],
  },
  {
    info: { category: "appliance", brand: "Samsung", model: "Frigorifer RB34", year: 2023, code: "SN-RB34-2023-0071", origin: "Suwon, Koreja e Jugut", condition: "new" },
    events: [
      ev("manufactured", "2023-06-05", "Suwon, Koreja e Jugut"),
      ev("imported", "2023-08-19", "Porti i Durrësit", "Dërgesë me kontejner"),
      ev("sold", "2023-09-02", "Dyqani Elektronika, Prishtinë", "Garancia 5 vjet (deri në shtator 2028)"),
      ev("service", "2025-01-15", "Servisi i autorizuar Samsung", "U ndërrua termostati (në garanci)"),
      ev("verified", "2025-01-15", "Prishtinë, Kosovë", "Numri serik përputhet me prodhuesin"),
    ],
  },
  {
    info: { category: "appliance", brand: "Bosch", model: "Lavatriçe Serie 6", year: 2021, code: "SN-WAU28-2021-552", origin: "Nauen, Gjermani", condition: "used" },
    events: [
      ev("manufactured", "2021-03-10", "Nauen, Gjermani"),
      ev("sold", "2025-10-01", "Shitje online, Gjilan", "Shitur si \"e re në kuti\""),
      ev("flagged", "2025-10-20", "Gjilan, Kosovë", "Numri serik nuk përputhet me etiketën e prodhuesit – mundësi falsifikimi"),
    ],
  },
];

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
  for (const { info, events } of PRODUCTS) {
    const p = await Product.create({ ...info, createdBy: BY, events });
    console.log(`📦 ${p.brand} ${p.model} → ${p.status}`);
  }

  console.log("✅ Të dhënat demo u shtuan.");
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("❌ Seed dështoi:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});