/**
 * ABI e smart contract-it TrueTag.
 * ⚠️ Zëvendësojeni me ABI-në e vërtetë të kontratës suaj.
 */
export const TRUETAG_ABI = [
  {
    type: "function",
    name: "registerProduct",
    stateMutability: "nonpayable",
    inputs: [
      { name: "code", type: "string" },
      { name: "name", type: "string" },
      { name: "origin", type: "string" },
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
  {
    type: "event",
    name: "ProductRegistered",
    anonymous: false,
    inputs: [
      { name: "code", type: "string", indexed: false },
      { name: "registeredBy", type: "address", indexed: true },
    ],
  },
];

export const CHAIN_STATUSES = ["registered", "verified", "flagged"];