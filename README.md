# TrueTag – Digital Vehicle Passport

**BlockJump Open Innovation Challenges 2026 · Challenge 2 – Digital Product Passports**

TrueTag is a **Digital Product Passport for used vehicles**. Authorized service centres, importers and
inspection stations record a vehicle's **origin**, **lifecycle** (owners, services, accidents, repairs,
inspections, imports) and **compliance** data (emission class, technical inspection validity).
A buyer, the police or customs scan the QR code and get a passport they can trust:

- an **A–F trust grade** with the reasons behind it
- a **mileage chart** with automatic **odometer rollback detection**
- VIN decoding (manufacturer country, model year)
- a printable PDF report
- **verification against the Compellio Registry and the blockchain**

## How we use the Compellio Registry API

Every vehicle is a **TAR (Tokenized Asset Record)** in the Compellio Registry.

| Action in TrueTag | Registry API call |
|---|---|
| Register a vehicle → passport v1 | `POST /api/v1/TAR` (JCS-canonical JSON, schema `truetag.vehicle-passport.v2`) |
| Every new event (service, accident, inspection…) → new passport version | `PUT /api/v1/TAR/{id}` |
| Public verification page | `GET /api/v1/TAR/{id}` + `totalVersions()` / `getChecksum()` read directly from the TAR contract |
| Passport version history | `GET /api/v1/TAR/version/{id}:{n}` for every version, each compared with its on-chain checksum |

Verification is three-way: **database ↔ Registry ↔ blockchain**. TrueTag recomputes the SHA-256 of the
JCS-canonical (RFC 8785) passport and compares it with the checksum stored in the TAR contract.
If anyone edits the history in the database (for example lowers the mileage), the passport shows
**"Data has been changed"**.

The code is in `backend/src/services/compellio.js`.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, viem
- **Backend:** Node.js, Express, MongoDB (Mongoose)
- **Compellio Registry:** DCAP.Web (`ghcr.io/compellio/dcap-web`) + local chain (Anvil) + Otterscan explorer
- **Extra:** `TrueTagV2` smart contract on Polygon Amoy (authorized issuers, on-chain mileage-rollback check)

## Run it locally

Requirements: Node.js 20+, Docker Desktop, a MongoDB database (MongoDB Atlas free tier works).

```bash
# 1. Compellio Registry + local chain + explorer
docker compose up -d
#    Registry Swagger → http://localhost:6060/swagger
#    Explorer         → http://localhost:5100

# 1. Compellio Registry + local chain + explorer
docker compose up -d
#    Registry Swagger → http://localhost:6060/swagger
#    Explorer         → http://localhost:5100
#    Note: we expose the Registry on port 6060 (instead of 8080 from the Getting Started guide)
#    so it does not clash with a Registry you may already be running.

# 2. Backend
cd backend
cp .env.example .env          # fill in MONGODB_URI and JWT_SECRET
npm install
npm run seed                  # 10 demo vehicles, each registered as a TAR in the Compellio Registry
npm run dev                   # http://localhost:5000/api

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Demo login: `admin@truetag.com` / `Truetag123`

### Demo vehicles

| Vehicle | What it shows |
|---|---|
| VW Golf 7 | Clean, verified history, valid inspection |
| BMW 320d | **Odometer rollback** 187,300 → 89,500 km at import + severe accident |
| Mercedes C 220d | Rollback of ~93,500 km after import from Switzerland |
| Opel Astra K | Small rollback (132,400 → 128,900 km) – also detected |
| Renault Clio IV | Total loss in Italy, rebuilt and imported |
| Škoda Octavia | New car from the dealer |
| Audi, Toyota, Peugeot, Ford | Different owners, services, accidents and inspection states |

## Project structure

```
truetag/
├── docker-compose.yml        # Compellio Registry + Anvil + explorer
├── backend/                  # Express API, MongoDB, Compellio integration
│   └── src/services/compellio.js
└── frontend/                 # React app (dashboard, public passport, PDF report)
```

## Team

- **Elda Jahiri** – full-stack development, smart contract
- **Anduena Shala** – Compellio Registry integration, testing
- **Rinesa Kamberi** – frontend development, demo video, report

Faculty of Electrical and Computer Engineering (FIEK), University of Prishtina
