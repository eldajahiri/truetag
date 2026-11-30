/**
 * ABI e smart contract-it TrueTag (contracts/TrueTag.sol).
 * Është e njëjta që del te Remix → Solidity Compiler → "ABI".
 */
export const TRUETAG_ABI = [
  { type: "constructor", stateMutability: "nonpayable", inputs: [] },
  {
    type: "function",
    name: "registerProduct",
    stateMutability: "nonpayable",
    inputs: [
      { name: "code", type: "string" },
      { name: "name", type: "string" },
      { name: "origin", type: "string" },
      { name: "status", type: "uint8" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "updateStatus",
    stateMutability: "nonpayable",
    inputs: [
      { name: "code", type: "string" },
      { name: "status", type: "uint8" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getProduct",
    stateMutability: "view",
    inputs: [{ name: "code", type: "string" }],
    outputs: [
      { name: "name", type: "string" },
      { name: "origin", type: "string" },
      { name: "status", type: "uint8" },
      { name: "registeredBy", type: "address" },
      { name: "timestamp", type: "uint256" },
      { name: "exists", type: "bool" },
    ],
  },
  { type: "function", name: "owner", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "totalProducts", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  {
    type: "event",
    name: "ProductRegistered",
    anonymous: false,
    inputs: [
      { name: "code", type: "string", indexed: false },
      { name: "registeredBy", type: "address", indexed: true },
      { name: "status", type: "uint8", indexed: false },
    ],
  },
  {
    type: "event",
    name: "StatusUpdated",
    anonymous: false,
    inputs: [
      { name: "code", type: "string", indexed: false },
      { name: "status", type: "uint8", indexed: false },
      { name: "updatedBy", type: "address", indexed: true },
    ],
  },
];

/** Indeksi i statusit në kontratë ↔ çelësi në frontend */
export const CHAIN_STATUSES = ["registered", "verified", "flagged"];