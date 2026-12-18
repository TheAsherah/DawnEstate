export const AVAILABILITY_STATUSES = [
  "available",
  "reserved",
  "sold",
  "rented",
  "unavailable",
];

export const STATUS_LABEL_KEYS = {
  available: "statusAvailable",
  reserved: "statusReserved",
  sold: "statusSold",
  rented: "statusRented",
  unavailable: "statusUnavailable",
};

// Properties created before this feature have no status: treat them as available.
export const isPropertyAvailable = (status) => !status || status === "available";
