// Të njëjtat rregulla si në frontend – backend-i i kontrollon prapë, sepse klientit s'i besohet kurrë.

export const CATEGORIES = {
  car: { label: "Veturë", hasMileage: true, maxKm: 2000000, newKmLimit: 1000 },
  bike: { label: "Biçikletë", hasMileage: true, maxKm: 200000, newKmLimit: 50 },
  appliance: { label: "Elektroshtëpiake", hasMileage: false },
  other: { label: "Tjetër", hasMileage: false },
};

export const EVENT_TYPES = {
  manufactured: {},
  imported: {},
  sold: { mileageRequired: ["car"] },
  service: { mileageRequired: ["car"] },
  inspection: { categories: ["car", "bike"], mileageRequired: ["car"] },
  accident: { categories: ["car", "bike"] },
  repair: {},
  verified: {},
  flagged: {},
};

export const eventTypesFor = (category) =>
  Object.keys(EVENT_TYPES).filter(
    (k) => k !== "manufactured" && (!EVENT_TYPES[k].categories || EVENT_TYPES[k].categories.includes(category))
  );

export const SEVERITIES = ["light", "medium", "severe"];
export const STATUSES = ["registered", "verified", "flagged"];
export const CONDITIONS = ["new", "used"];