

export const CATEGORIES = {
  car: { label: "Veturë", hasMileage: true, maxKm: 2000000, newKmLimit: 1000 },
};

export const FUELS = ["diesel", "petrol", "hybrid", "electric", "lpg"];

export const EVENT_TYPES = {
  manufactured: {},
  imported: {},
  sold: { mileageRequired: true },
  service: { mileageRequired: true },
  inspection: { mileageRequired: true },
  accident: {},
  repair: {},
  verified: {},
  flagged: {},
};

/** Ngjarjet që mund të shtohen (pa "Prodhuar", që krijohet automatikisht) */
export const eventTypesFor = () => Object.keys(EVENT_TYPES).filter((k) => k !== "manufactured");

export const SEVERITIES = ["light", "medium", "severe"];
export const STATUSES = ["registered", "verified", "flagged"];
export const CONDITIONS = ["new", "used"];