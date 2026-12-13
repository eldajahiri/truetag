/**
 * 10 vetura demo për pasaportën digjitale.
 * I njëjti skedar përdoret te backend-i (seed) dhe te frontend-i (mënyra demo).
 *
 * Çdo ngjarje: [lloji, data, vendi, shënimi, { mileage, severity }]
 */
export const DEMO_VEHICLES = [
  // 1) E pastër dhe e verifikuar – një aksident i lehtë
  {
    code: "WVWZZZAUZHW123456",
    brand: "Volkswagen",
    model: "Golf 7",
    year: 2017,
    origin: "Wolfsburg, Gjermani",
    condition: "used",
    fuel: "diesel",
    engine: "1.6 TDI · 115 KS",
    color: "Gri",
    events: [
      ["manufactured", "2017-03-14", "Wolfsburg, Gjermani", "Dalë nga fabrika"],
      ["sold", "2017-05-02", "VW Autohaus München", "Pronari i parë", { mileage: 15 }],
      ["service", "2019-04-10", "VW Service München", "Servisi i rregullt – vaj dhe filtra", { mileage: 45200 }],
      ["accident", "2020-11-21", "München, Gjermani", "Goditje e lehtë në parakolpin e pasmë", { mileage: 61000, severity: "light" }],
      ["repair", "2020-12-03", "Autoservis Bauer, München", "U ndërrua parakolpi i pasmë", { mileage: 61050 }],
      ["inspection", "2022-03-08", "TÜV München", "Kaloi kontrollin teknik", { mileage: 98700 }],
      ["imported", "2023-04-18", "Dogana Merdare, Kosovë", "Importuar nga Gjermania", { mileage: 118400 }],
      ["sold", "2023-05-06", "Prishtinë, Kosovë", "Pronari i dytë", { mileage: 118600 }],
      ["inspection", "2025-06-12", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 139850 }],
      ["verified", "2025-06-12", "Prishtinë, Kosovë", "Historiku përputhet me librezën e servisit"],
      ["inspection", "2026-06-10", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 157300 }],
    ],
  },

  // 2) Kilometrazh i kthyer gjatë importit (187.300 → 89.500) + aksident i rëndë
  {
    code: "WBA8E11050K123789",
    brand: "BMW",
    model: "320d",
    year: 2015,
    origin: "München, Gjermani",
    condition: "used",
    fuel: "diesel",
    engine: "2.0d · 190 KS",
    color: "E zezë",
    events: [
      ["manufactured", "2015-02-09", "München, Gjermani", "Dalë nga fabrika"],
      ["sold", "2015-03-20", "BMW Niederlassung Stuttgart", "Pronari i parë", { mileage: 20 }],
      ["service", "2018-06-01", "BMW Service Stuttgart", "Servis i madh", { mileage: 98000 }],
      ["accident", "2019-09-14", "Autostrada A8, Gjermani", "Goditje frontale – u aktivizuan airbag-ët", { mileage: 131200, severity: "severe" }],
      ["repair", "2019-11-02", "Karosseriewerk Stuttgart", "Riparim i pjesës së përparme", { mileage: 131250 }],
      ["inspection", "2021-07-22", "TÜV Stuttgart", "Kontroll teknik", { mileage: 187300 }],
      ["imported", "2024-03-11", "Dogana Vërmicë, Kosovë", "Importuar nga Gjermania", { mileage: 89500 }],
      ["sold", "2024-03-30", "Ferizaj, Kosovë", "Pronari i tretë", { mileage: 89700 }],
    ],
  },

  // 3) E re nga salloni
  {
    code: "TMBJJ7NE5T0123456",
    brand: "Škoda",
    model: "Octavia",
    year: 2026,
    origin: "Mladá Boleslav, Çeki",
    condition: "new",
    fuel: "petrol",
    engine: "1.5 TSI · 150 KS",
    color: "E bardhë",
    events: [
      ["manufactured", "2026-01-20", "Mladá Boleslav, Çeki", "Dalë nga fabrika"],
      ["imported", "2026-02-15", "Porti i Durrësit → Prishtinë", "Transport me kamion", { mileage: 12 }],
      ["sold", "2026-03-04", "Auto Salloni Škoda, Prishtinë", "Pronari i parë – garanci 5 vjet", { mileage: 25 }],
      ["service", "2026-09-18", "Škoda Servis Prishtinë", "Servisi i parë falas", { mileage: 9800 }],
      ["verified", "2026-09-18", "Prishtinë, Kosovë", "Veturë nga salloni i autorizuar"],
    ],
  },

  // 4) Tre pronarë, importuar, histori e pastër
  {
    code: "WAUZZZF40KA012345",
    brand: "Audi",
    model: "A4 Avant",
    year: 2019,
    origin: "Ingolstadt, Gjermani",
    condition: "used",
    fuel: "diesel",
    engine: "2.0 TDI · 150 KS",
    color: "E zezë",
    events: [
      ["manufactured", "2019-01-22", "Ingolstadt, Gjermani", "Dalë nga fabrika"],
      ["sold", "2019-03-15", "Audi Zentrum Köln", "Pronari i parë (veturë zyrtare)", { mileage: 30 }],
      ["service", "2020-04-02", "Audi Service Köln", "Servis vjetor", { mileage: 38100 }],
      ["sold", "2021-02-10", "Düsseldorf, Gjermani", "Pronari i dytë", { mileage: 61200 }],
      ["service", "2022-05-19", "Audi Service Düsseldorf", "Servis i madh + rrip", { mileage: 98400 }],
      ["imported", "2023-09-04", "Dogana Merdare, Kosovë", "Importuar nga Gjermania", { mileage: 124600 }],
      ["sold", "2023-09-20", "Pejë, Kosovë", "Pronari i tretë", { mileage: 124900 }],
      ["inspection", "2025-10-03", "Qendra e kontrollit teknik, Pejë", "Kaloi kontrollin teknik", { mileage: 151300 }],
      ["verified", "2025-10-03", "Pejë, Kosovë", "Dokumentet dhe VIN-i u kontrolluan"],
    ],
  },

  // 5) Importuar nga Zvicra – km i ulur me 93.500 km
  {
    code: "WDD205004G1R12345",
    brand: "Mercedes-Benz",
    model: "C 220d",
    year: 2016,
    origin: "Bremen, Gjermani",
    condition: "used",
    fuel: "diesel",
    engine: "2.1 CDI · 170 KS",
    color: "Argjendi",
    events: [
      ["manufactured", "2016-04-05", "Bremen, Gjermani", "Dalë nga fabrika"],
      ["sold", "2016-06-01", "Mercedes-Benz Zürich", "Pronari i parë", { mileage: 40 }],
      ["service", "2018-05-14", "Mercedes Service Zürich", "Servis A", { mileage: 72300 }],
      ["accident", "2019-12-02", "Bern, Zvicër", "Goditje anësore në derën e djathtë", { mileage: 128700, severity: "medium" }],
      ["repair", "2020-01-15", "Carrosserie Bern", "U ndërruan dy dyert e djathta", { mileage: 128900 }],
      ["service", "2021-09-30", "Mercedes Service Bern", "Servis B", { mileage: 198400 }],
      ["sold", "2022-06-10", "Basel, Zvicër", "Pronari i dytë", { mileage: 241500 }],
      ["imported", "2023-08-22", "Dogana Merdare, Kosovë", "Importuar nga Zvicra", { mileage: 148000 }],
      ["sold", "2023-09-05", "Gjilan, Kosovë", "Pronari i tretë", { mileage: 148300 }],
    ],
  },

  // 6) Një pronar, km i ulët, ende pa verifikim
  {
    code: "VNKKH3D30LA123456",
    brand: "Toyota",
    model: "Yaris Hybrid",
    year: 2020,
    origin: "Valenciennes, Francë",
    condition: "used",
    fuel: "hybrid",
    engine: "1.5 Hybrid · 116 KS",
    color: "E kuqe",
    events: [
      ["manufactured", "2020-05-11", "Valenciennes, Francë", "Dalë nga fabrika"],
      ["sold", "2020-07-03", "Toyota Center Prishtinë", "Pronari i parë", { mileage: 15 }],
      ["service", "2021-07-10", "Toyota Center Prishtinë", "Servis vjetor", { mileage: 11800 }],
      ["service", "2022-07-14", "Toyota Center Prishtinë", "Servis vjetor", { mileage: 23400 }],
      ["service", "2024-07-02", "Toyota Center Prishtinë", "Servis + baterisë hibride i kontrolluar", { mileage: 44100 }],
      ["inspection", "2025-07-08", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 53900 }],
      ["inspection", "2026-07-06", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 63500 }],
    ],
  },

  // 7) Aksident i rëndë (dëm total) në Itali, rindërtuar dhe importuar
  {
    code: "VF1RJA00XJ0123456",
    brand: "Renault",
    model: "Clio IV",
    year: 2018,
    origin: "Bursa, Turqi",
    condition: "used",
    fuel: "petrol",
    engine: "0.9 TCe · 90 KS",
    color: "Blu",
    events: [
      ["manufactured", "2018-02-19", "Bursa, Turqi", "Dalë nga fabrika"],
      ["sold", "2018-04-11", "Renault Milano", "Pronari i parë", { mileage: 10 }],
      ["service", "2019-05-06", "Renault Service Milano", "Servis vjetor", { mileage: 21400 }],
      ["accident", "2020-10-17", "A1 Milano–Bologna, Itali", "Rrokullisje – dëm total nga sigurimi", { mileage: 39800, severity: "severe" }],
      ["repair", "2021-03-22", "Officina Rossi, Bologna", "Rindërtuar: kabina, airbag-ët dhe pezullimi", { mileage: 39850 }],
      ["imported", "2021-06-14", "Porti i Durrësit → Prishtinë", "Importuar nga Italia", { mileage: 40100 }],
      ["sold", "2021-06-30", "Prizren, Kosovë", "Pronari i dytë", { mileage: 40300 }],
      ["inspection", "2024-06-20", "Qendra e kontrollit teknik, Prizren", "Kaloi kontrollin teknik", { mileage: 78600 }],
    ],
  },

  // 8) Ulje e vogël e km (132.400 → 128.900) – edhe ajo zbulohet
  {
    code: "W0LBF6EC1HG123456",
    brand: "Opel",
    model: "Astra K",
    year: 2017,
    origin: "Gliwice, Poloni",
    condition: "used",
    fuel: "diesel",
    engine: "1.6 CDTI · 110 KS",
    color: "E bardhë",
    events: [
      ["manufactured", "2017-06-12", "Gliwice, Poloni", "Dalë nga fabrika"],
      ["sold", "2017-08-01", "Opel Autohaus Graz", "Pronari i parë", { mileage: 20 }],
      ["service", "2019-08-21", "Opel Service Graz", "Servis", { mileage: 64100 }],
      ["service", "2021-05-03", "Opel Service Graz", "Servis + ndërrim frenash", { mileage: 132400 }],
      ["imported", "2022-04-11", "Dogana Vërmicë, Kosovë", "Importuar nga Austria", { mileage: 128900 }],
      ["sold", "2022-04-25", "Mitrovicë, Kosovë", "Pronari i dytë", { mileage: 129100 }],
      ["inspection", "2025-04-29", "Qendra e kontrollit teknik, Mitrovicë", "Kaloi kontrollin teknik", { mileage: 181200 }],
    ],
  },

  // 9) Një pronar, servise të rregullta, e verifikuar
  {
    code: "VF3MCYHZRMS123456",
    brand: "Peugeot",
    model: "3008",
    year: 2021,
    origin: "Sochaux, Francë",
    condition: "used",
    fuel: "diesel",
    engine: "1.5 BlueHDi · 130 KS",
    color: "Gri e errët",
    events: [
      ["manufactured", "2021-03-02", "Sochaux, Francë", "Dalë nga fabrika"],
      ["sold", "2021-04-20", "Peugeot Prishtinë", "Pronari i parë", { mileage: 20 }],
      ["service", "2022-04-25", "Peugeot Servis Prishtinë", "Servis vjetor", { mileage: 18900 }],
      ["service", "2023-04-28", "Peugeot Servis Prishtinë", "Servis vjetor", { mileage: 37600 }],
      ["service", "2024-05-02", "Peugeot Servis Prishtinë", "Servis vjetor", { mileage: 55200 }],
      ["service", "2025-05-06", "Peugeot Servis Prishtinë", "Servis vjetor", { mileage: 73800 }],
      ["verified", "2025-05-06", "Prishtinë, Kosovë", "Libreza e servisit e plotë"],
      ["inspection", "2026-05-08", "Qendra e kontrollit teknik, Prishtinë", "Kaloi kontrollin teknik", { mileage: 92100 }],
    ],
  },

  // 10) Katër pronarë, dy aksidente, 4 vite pa të dhëna
  {
    code: "WF0XXXGCDEA123456",
    brand: "Ford",
    model: "Focus",
    year: 2014,
    origin: "Saarlouis, Gjermani",
    condition: "used",
    fuel: "petrol",
    engine: "1.0 EcoBoost · 125 KS",
    color: "Argjendi",
    events: [
      ["manufactured", "2014-01-27", "Saarlouis, Gjermani", "Dalë nga fabrika"],
      ["sold", "2014-03-10", "Ford Store Köln", "Pronari i parë", { mileage: 10 }],
      ["accident", "2015-11-08", "Köln, Gjermani", "Goditje nga pas në semafor", { mileage: 41200, severity: "medium" }],
      ["sold", "2016-05-20", "Bonn, Gjermani", "Pronari i dytë", { mileage: 58900 }],
      ["sold", "2020-09-14", "Hamburg, Gjermani", "Pronari i tretë", { mileage: 152300 }],
      ["accident", "2021-02-03", "Hamburg, Gjermani", "Rrëshqitje në akull – dëm në krahun e majtë", { mileage: 166700, severity: "medium" }],
      ["imported", "2022-10-17", "Dogana Merdare, Kosovë", "Importuar nga Gjermania", { mileage: 205400 }],
      ["sold", "2022-11-02", "Ferizaj, Kosovë", "Pronari i katërt", { mileage: 205700 }],
      ["inspection", "2025-11-12", "Qendra e kontrollit teknik, Ferizaj", "Kaloi kontrollin teknik", { mileage: 251900 }],
    ],
  },
];