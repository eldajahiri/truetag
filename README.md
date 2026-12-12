#  TrueTag – Gjurmimi dhe verifikimi i produkteve në blockchain

**TrueTag** është një aplikacion web për regjistrimin, gjurmimin dhe verifikimin e historisë së produkteve – veturave, biçikletave, elektroshtëpiakeve dhe sendeve të tjera. Çdo produkt ka historikun e vet (prodhimi, importi, shitjet, servisimet, aksidentet, kilometrat, pronarët), ndërsa të dhënat kryesore ruhen edhe në **blockchain-in Polygon**, ku nuk mund të ndryshohen.

Qëllimi: blerësi i një vetureje ose produkti të përdorur të mund të kontrollojë nëse historia është e vërtetë – p.sh. nëse **kilometrat janë kthyer mbrapsht**, sa **aksidente** ka pasur dhe sa **pronarë**.

 **Autore:** Elda Jahiri

---

##  Kërkesat e projektit

- [x] GitHub dhe inicializimi i Git
- [x] Backend dhe databazë me **MongoDB**
- [x] Frontend me **React + Tailwind CSS + Vite**
- [x] Komunikimi me blockchain përmes **viem**
- [x] **ABI** e smart contract-it për komunikim me blockchain
- [x] **Polygon** (smart contract i vendosur në Polygon Amoy Testnet; i gatshëm për Mainnet)

---

##  Smart contract-i

| | |
|---|---|
| **Rrjeti** | Polygon Amoy Testnet (Chain ID `80002`) |
| **Adresa e kontratës** | [`0x0aC6CcEafa68c6ffc9ed9C2F27AC37a6ccA042d8`](https://amoy.polygonscan.com/address/0x0aC6CcEafa68c6ffc9ed9C2F27AC37a6ccA042d8) |
| **Transaksioni i parë (registerProduct)** | [`0x2508a9e4…4191608`](https://amoy.polygonscan.com/tx/0x2508a9e4900a63aef07af0e49e0a226185c964a2ec7f0cb793f86c4144191608) |
| **Gjuha** | Solidity `^0.8.24` |
| **Kodi** | [`contracts/TrueTag.sol`](contracts/TrueTag.sol) |
| **ABI** | [`frontend/src/lib/truetagAbi.js`](frontend/src/lib/truetagAbi.js) |

### Funksionet e kontratës

| Funksioni | Lloji | Përshkrimi |
|---|---|---|
| `registerProduct(code, name, origin, status)` | shkrim (kërkon gas) | Regjistron një produkt të ri. I njëjti kod nuk mund të regjistrohet dy herë. |
| `updateStatus(code, status)` | shkrim (kërkon gas) | Ndryshon statusin – vetëm ai që e regjistroi ose pronari i kontratës. |
| `getProduct(code)` | lexim (falas) | Kthen emrin, origjinën, statusin, adresën regjistruese dhe kohën. |
| `owner()`, `totalProducts()` | lexim (falas) | Pronari i kontratës dhe numri i produkteve. |

Statuset: `0 = I regjistruar`, `1 = Verifikuar`, `2 = I dyshimtë`.
Eventet: `ProductRegistered`, `StatusUpdated`.

---

##  Arkitektura

```
 ┌──────────────────────┐    fetch /api     ┌──────────────────────┐     Mongoose     ┌──────────────┐
 │  Frontend            │ ────────────────► │  Backend             │ ───────────────► │  MongoDB     │
 │  React + Vite +      │ ◄──────────────── │  Node.js + Express   │ ◄─────────────── │  Atlas       │
 │  Tailwind            │    JSON + JWT     │  (REST API)          │                  └──────────────┘
 └──────────┬───────────┘                   └──────────────────────┘
            │ viem + ABI
            ▼
 ┌──────────────────────┐
 │  MetaMask  ──►  Smart contract TrueTag në Polygon     │
 └──────────────────────┘
```

- **MongoDB** ruan të gjitha të dhënat e detajuara (përdoruesit, produktet, historikun e plotë).
- **Blockchain** ruan "gjurmën" e pandryshueshme të produktit (kodi, emri, origjina, statusi). Butoni **"Verifiko në Polygon"** i krahason të dhënat e databazës me ato në kontratë.

---

##  Funksionalitetet

**Përdoruesit**
- Regjistrim (emri, mbiemri, email, fjalëkalimi, konfirmimi) dhe kyçje me **JWT**
- Validim i plotë me mesazh gabimi nën secilën fushë (min. 8 shenja, shkronjë e madhe, numër, simbol; fjalëkalimet duhet të përputhen)
- Tregues i fortësisë së fjalëkalimit

**Produktet**
- Kategoritë: vetura, biçikleta, elektroshtëpiake, të tjera
- Kodi: **VIN** (17 shenja, pa I/O/Q) për vetura, **numër serik** për të tjerat
- Gjendja: e re / e përdorur, kilometrat, numri i pronarëve, aksidentet
- Kërkim dhe filtrim sipas kategorisë dhe statusit
- Faqja e detajeve me historik në formë **timeline**
- **Kod QR** për çdo produkt dhe faqe publike verifikimi

**Historiku dhe analiza**
- Ngjarje: prodhim, import, shitje/ndërrim pronari, servis, kontroll teknik, aksident, riparim, verifikim
- Zbulimi automatik i **kthimit të kilometrave** (rollback) → produkti shënohet "I dyshimtë"
- Statuset me ngjyra: 🔵 I regjistruar · 🟢 Verifikuar · 🔴 I dyshimtë

**Blockchain**
- Lidhja e portofolit **MetaMask**
- Regjistrimi i produktit në smart contract
- Verifikimi i të dhënave nga kontrata (pa portofol)
- Përditësimi i statusit në zinxhir
- Linku i transaksionit në Polygonscan
- Mënyrë **simulimi** kur nuk ka adresë kontrate (për demo)

**Të tjera**
- Dizajn **responsive** (funksionon edhe në telefon)
- Të gjitha kërkesat `fetch` kontrollojnë `res.ok` dhe tregojnë mesazhe gabimi **në shqip**
- Njoftime (toast), faqe 404, ErrorBoundary

---

##  Teknologjitë

| Pjesa | Teknologjitë |
|---|---|
| Frontend | React 19, Vite 6, Tailwind CSS v4, React Router 7, lucide-react, qrcode.react |
| Backend | Node.js, Express 5, Mongoose 8, bcryptjs, jsonwebtoken, cors, dotenv |
| Databaza | MongoDB Atlas |
| Blockchain | Solidity, Remix IDE, viem, MetaMask, Polygon Amoy |

---

