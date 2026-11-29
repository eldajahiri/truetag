/**
 * Backend provizor (mock) – përdoret kur VITE_USE_MOCK=true.
 * Të dhënat ruhen në localStorage të shfletuesit.
 */
import { ApiError } from "./client";
import { computeStatus } from "../utils/history";

const DB_KEY = "truetag_mock_db_v2";
const OLD_DB_KEY = "truetag_mock_db_v1";
export const CHAIN_KEY = "truetag_mock_chain_v2";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const latency = () => wait(300 + Math.random() * 600);
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = (x) => JSON.parse(JSON.stringify(x));
const iso = (date) => new Date(`${date}T10:00:00`).toISOString();
const byDate = (a, b) => new Date(a.at) - new Date(b.at);

const ADMIN = { id: "u1", firstName: "Admin", lastName: "TrueTag", name: "Admin TrueTag", email: "admin@truetag.com", password: "Truetag123", role: "admin" };

const ev = (type, date, location, note = "", extra = {}, by = "admin@truetag.com") => ({
  id: uid(),
  type,
  at: iso(date),
  location,
  note,
  ...extra,
  by,
});

function makeProduct(info, events, registeredAt, createdBy = "admin@truetag.com") {
  const sorted = [...events].sort(byDate);
  const product = {
    id: uid(),
    ...info,
    name: `${info.brand} ${info.model}`,
    createdAt: iso(registeredAt),
    updatedAt: sorted[sorted.length - 1].at,
    createdBy,
    events: sorted,
  };
  product.status = computeStatus(product);
  return product;
}

function seed() {
  // Ruaj llogaritë që janë krijuar më parë
  let users = [ADMIN];
  try {
    const old = JSON.parse(localStorage.getItem(OLD_DB_KEY));
    if (old?.users?.length) users = old.users;
  } catch {
    /* injoro */
  }

  return {
    users,
    products: [
      // 1) Veturë e përdorur, aksident i lehtë, e verifikuar
      makeProduct(
        { category: "car", brand: "Volkswagen", model: "Golf 7", year: 2017, code: "WVWZZZAUZHW123456", origin: "Wolfsburg, Gjermani", condition: "used" },
        [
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
        "2023-05-06"
      ),

      // 2) Veturë me kilometrazh të kthyer mbrapsht – zbulohet automatikisht
      makeProduct(
        { category: "car", brand: "BMW", model: "320d", year: 2015, code: "WBA8E11050K123789", origin: "München, Gjermani", condition: "used" },
        [
          ev("manufactured", "2015-02-09", "München, Gjermani", "Motor 2.0 dizel"),
          ev("sold", "2015-03-20", "Stuttgart, Gjermani", "Pronari i parë", { mileage: 20 }),
          ev("service", "2018-06-01", "BMW Service Stuttgart", "Servis i madh", { mileage: 98000 }),
          ev("accident", "2019-09-14", "Autostrada A8, Gjermani", "Goditje frontale – u aktivizuan airbag-ët", { mileage: 131200, severity: "severe" }),
          ev("repair", "2019-11-02", "Stuttgart, Gjermani", "Riparim i pjesës së përparme", { mileage: 131250 }),
          ev("inspection", "2021-07-22", "TÜV Stuttgart", "Kontroll teknik", { mileage: 187300 }),
          ev("imported", "2024-03-11", "Dogana Vërmicë, Kosovë", "Importuar nga Gjermania", { mileage: 89500 }),
          ev("sold", "2024-03-30", "Ferizaj, Kosovë", "Pronari i tretë", { mileage: 89700 }),
        ],
        "2024-03-30"
      ),

      // 3) Veturë e re, pronari i parë
      makeProduct(
        { category: "car", brand: "Škoda", model: "Octavia", year: 2026, code: "TMBJJ7NE5R0123456", origin: "Mladá Boleslav, Çeki", condition: "new" },
        [
          ev("manufactured", "2026-01-20", "Mladá Boleslav, Çeki"),
          ev("imported", "2026-02-15", "Porti i Durrësit → Prishtinë", "Transport me kamion", { mileage: 12 }),
          ev("sold", "2026-03-04", "Auto Salloni, Prishtinë", "Pronari i parë – garanci 5 vjet", { mileage: 25 }),
          ev("verified", "2026-03-04", "Prishtinë, Kosovë", "Veturë e re nga salloni i autorizuar"),
        ],
        "2026-03-04"
      ),

      // 4) Biçikletë e përdorur me një rënie
      makeProduct(
        { category: "bike", brand: "Trek", model: "Marlin 7", year: 2022, code: "WTU-2022-48213", origin: "Waterloo, SHBA", condition: "used" },
        [
          ev("manufactured", "2022-02-10", "Waterloo, SHBA", "Kornizë alumini, madhësia L"),
          ev("sold", "2022-04-15", "Bike Shop, Prishtinë", "Pronari i parë", { mileage: 0 }),
          ev("service", "2023-05-20", "Bike Shop, Prishtinë", "Ndërrim zinxhiri dhe frenash", { mileage: 1200 }),
          ev("accident", "2024-08-03", "Rugovë, Pejë", "Rënie në shteg – korniza pa dëmtime", { mileage: 2600, severity: "light" }),
          ev("sold", "2025-04-12", "Pejë, Kosovë", "Pronari i dytë", { mileage: 3400 }),
        ],
        "2025-04-12"
      ),

      // 5) Frigorifer i ri me garanci
      makeProduct(
        { category: "appliance", brand: "Samsung", model: "Frigorifer RB34", year: 2023, code: "SN-RB34-2023-0071", origin: "Suwon, Koreja e Jugut", condition: "new" },
        [
          ev("manufactured", "2023-06-05", "Suwon, Koreja e Jugut"),
          ev("imported", "2023-08-19", "Porti i Durrësit", "Dërgesë me kontejner"),
          ev("sold", "2023-09-02", "Dyqani Elektronika, Prishtinë", "Garancia 5 vjet (deri në shtator 2028)"),
          ev("service", "2025-01-15", "Servisi i autorizuar Samsung", "U ndërrua termostati (në garanci)"),
          ev("verified", "2025-01-15", "Prishtinë, Kosovë", "Numri serik përputhet me prodhuesin"),
        ],
        "2023-09-02"
      ),

      // 6) Lavatriçe me numër serik të dyshimtë
      makeProduct(
        { category: "appliance", brand: "Bosch", model: "Lavatriçe Serie 6", year: 2021, code: "SN-WAU28-2021-552", origin: "Nauen, Gjermani", condition: "used" },
        [
          ev("manufactured", "2021-03-10", "Nauen, Gjermani"),
          ev("sold", "2025-10-01", "Shitje online, Gjilan", "Shitur si \"e re në kuti\""),
          ev("flagged", "2025-10-20", "Gjilan, Kosovë", "Numri serik nuk përputhet me etiketën e prodhuesit – mundësi falsifikimi"),
        ],
        "2025-10-01"
      ),
    ],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* të dhëna të prishura → rifillo */
  }
  const db = seed();
  save(db);
  return db;
}

function save(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* localStorage plot ose i bllokuar */
  }
}

export function resetMockDb() {
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(CHAIN_KEY);
}

const tokenFor = (email) => `mock.${btoa(email)}`;
const publicUser = ({ password: _pw, ...u }) => u;

function userFromToken(db, token) {
  const expired = () => new ApiError("Sesioni ka skaduar. Ju lutem kyçuni përsëri.", 401);
  if (!token || !token.startsWith("mock.")) throw expired();
  let email;
  try {
    email = atob(token.slice(5));
  } catch {
    throw expired();
  }
  const user = db.users.find((u) => u.email === email);
  if (!user) throw expired();
  return user;
}

function findOr404(db, code) {
  const p = db.products.find((x) => x.code === code);
  if (!p) throw new ApiError(`Asnjë produkt nuk është regjistruar me kodin “${code}”.`, 404);
  return p;
}

/** "2026-11-28" → ISO; nëse është sot, merr edhe orën aktuale */
function dateToIso(date) {
  const today = new Date();
  const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return date === local ? today.toISOString() : new Date(`${date}T12:00:00`).toISOString();
}

export const mockApi = {
  async login(email, password) {
    await latency();
    const db = load();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== password) {
      throw new ApiError("Email-i ose fjalëkalimi është i pasaktë.", 401);
    }
    return { token: tokenFor(user.email), user: publicUser(user) };
  },

  async register({ firstName, lastName, email, password }) {
    await latency();
    const db = load();
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new ApiError("Ekziston tashmë një llogari me këtë email.", 409);
    }
    const user = { id: uid(), firstName, lastName, name: `${firstName} ${lastName}`, email: email.toLowerCase(), password, role: "user" };
    db.users.push(user);
    save(db);
    return { token: tokenFor(user.email), user: publicUser(user) };
  },

  async me(token) {
    await wait(200);
    return publicUser(userFromToken(load(), token));
  },

  async listProducts(token) {
    await latency();
    const db = load();
    userFromToken(db, token);
    return clone(db.products).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getProduct(code, token) {
    await latency();
    const db = load();
    userFromToken(db, token);
    return clone(findOr404(db, code));
  },

  async createProduct(data, token) {
    await latency();
    const db = load();
    const user = userFromToken(db, token);
    if (db.products.some((p) => p.code === data.code)) {
      throw new ApiError("Ky VIN / numër serik është regjistruar tashmë.", 409);
    }
    const now = new Date().toISOString();
    const madeAt = new Date(`${data.year}-01-15T10:00:00`);
    const events = [
      {
        id: uid(),
        type: "manufactured",
        at: (madeAt > new Date() ? new Date() : madeAt).toISOString(),
        location: data.origin,
        note: data.note || "",
        by: user.email,
      },
    ];
    if (Number.isFinite(data.mileage)) {
      events.push({
        id: uid(),
        type: data.category === "car" || data.category === "bike" ? "inspection" : "service",
        at: now,
        location: "Regjistrimi në TrueTag",
        note: "Leximi i kilometrazhit gjatë regjistrimit",
        mileage: data.mileage,
        by: user.email,
      });
    }
    const product = {
      id: uid(),
      category: data.category,
      brand: data.brand,
      model: data.model,
      name: `${data.brand} ${data.model}`,
      year: data.year,
      code: data.code,
      origin: data.origin,
      condition: data.condition,
      createdAt: now,
      updatedAt: now,
      createdBy: user.email,
      events,
    };
    product.status = computeStatus(product);
    db.products.push(product);
    save(db);
    return clone(product);
  },

  async addEvent(code, data, token) {
    await latency();
    const db = load();
    const user = userFromToken(db, token);
    const product = findOr404(db, code);
    product.events.push({
      id: uid(),
      type: data.type,
      at: dateToIso(data.date),
      location: data.location,
      note: data.note || "",
      ...(Number.isFinite(data.mileage) ? { mileage: data.mileage } : {}),
      ...(data.severity ? { severity: data.severity } : {}),
      by: user.email,
    });
    product.events.sort(byDate);
    product.status = computeStatus(product);
    product.updatedAt = new Date().toISOString();
    save(db);
    return clone(product);
  },

  // Endpoint publik – nuk kërkon kyçje
  async verify(code) {
    await latency();
    const { createdBy: _c, ...rest } = clone(findOr404(load(), code));
    return rest;
  },
};