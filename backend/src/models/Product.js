import mongoose from "mongoose";
import { CATEGORIES, CONDITIONS, EVENT_TYPES, FUELS, SEVERITIES, STATUSES } from "../utils/constants.js";
import { computeStatus } from "../utils/history.js";

// Një ngjarje në historik (servis, aksident, ndërrim pronari...)
const eventSchema = new mongoose.Schema({
  type: { type: String, enum: Object.keys(EVENT_TYPES), required: true },
  at: { type: Date, required: true },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  note: { type: String, trim: true, maxlength: 200, default: "" },
  mileage: { type: Number, min: 0 },
  severity: { type: String, enum: SEVERITIES },
  by: { type: String },
});

const productSchema = new mongoose.Schema(
  {
    category: { type: String, enum: Object.keys(CATEGORIES), default: "car" }, // vetëm automjete
    brand: { type: String, required: true, trim: true, maxlength: 30 },
    model: { type: String, required: true, trim: true, maxlength: 40 },
    year: { type: Number, required: true, min: 1950 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // VIN (17 karaktere)
    origin: { type: String, required: true, trim: true },
    condition: { type: String, enum: CONDITIONS, required: true },
    fuel: { type: String, enum: FUELS },
    engine: { type: String, trim: true, maxlength: 40, default: "" }, // p.sh. "2.0 TDI · 150 KS"
    color: { type: String, trim: true, maxlength: 20, default: "" },
    status: { type: String, enum: STATUSES, default: "registered" },
    createdBy: { type: String },
    events: [eventSchema],
    // Lidhja me Compellio Registry (TAR = Tokenized Asset Record)
    compellio: {
      tarId: { type: String }, // p.sh. urn:tar:eip155.31337:0xABC...
      version: { type: Number },
      checksum: { type: String },
      anchoredAt: { type: Date },
      anchoredUpdatedAt: { type: Date }, // updatedAt i veturës në momentin e ruajtjes
    },
  },
  { timestamps: true }
);

productSchema.virtual("name").get(function () {
  return `${this.brand} ${this.model}`;
});

// Para çdo ruajtjeje: rendit historikun sipas datës dhe llogarit statusin (zbulon kilometrazhin e manipuluar)
productSchema.pre("save", function () {
  this.events.sort((a, b) => a.at - b.at);
  this.status = computeStatus(this.events.map((e) => e.toObject()));
});

productSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    ret.events = (ret.events ?? []).map(({ _id, ...e }) => ({ ...e, id: e.id ?? String(_id) }));
    return ret;
  },
});

export default mongoose.model("Product", productSchema);