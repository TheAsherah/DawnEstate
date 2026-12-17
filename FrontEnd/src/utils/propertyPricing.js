import { addDays, differenceInCalendarDays } from "date-fns";

export function hasNumericPrice(price) {
  if (price === null || price === undefined || price === "") return false;
  const cleaned = Number(String(price).replace(/,/g, "").trim());
  return Number.isFinite(cleaned) && cleaned > 0;
}

export function normalizeRateRange(r) {
  const s = new Date(r.startDate);
  const e = new Date(r.endDate);
  return {
    ...r,
    start: new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()),
    end: new Date(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()),
    pricePerNight: Number(r.pricePerNight),
  };
}

/**
 * Returns the nightly rate for a specific calendar day.
 * If multiple customRates match a day, the last (most recently added) match wins.
 */
export function getRateForDate(day, normalizedRates = [], basePrice = null) {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  let matched = null;
  for (const r of normalizedRates) {
    if (d >= r.start && d <= r.end && Number.isFinite(r.pricePerNight)) {
      matched = r;
    }
  }
  if (matched) {
    return {
      price: matched.pricePerNight,
      isCustom: true,
      label: matched.label || "",
    };
  }
  if (hasNumericPrice(basePrice)) {
    return {
      price: Number(basePrice),
      isCustom: false,
      label: "",
    };
  }
  return {
    price: null,
    isCustom: false,
    label: "",
  };
}

/**
 * Calculates total stay price across each night from checkIn (inclusive) to checkOut (exclusive).
 */
export function calculateStayPricing(
  checkIn,
  checkOut,
  normalizedRates = [],
  basePrice = null
) {
  if (!checkIn || !checkOut) {
    return { nights: 0, total: null, hasUnpricedNights: false, breakdown: [] };
  }
  const nights = differenceInCalendarDays(checkOut, checkIn);
  if (nights <= 0) {
    return { nights: 0, total: null, hasUnpricedNights: false, breakdown: [] };
  }

  let total = 0;
  let hasUnpricedNights = false;
  const breakdown = [];

  for (let i = 0; i < nights; i++) {
    const nightDate = addDays(checkIn, i);
    const info = getRateForDate(nightDate, normalizedRates, basePrice);
    if (info.price === null) {
      hasUnpricedNights = true;
    } else {
      total += info.price;
    }
    breakdown.push({ date: nightDate, ...info });
  }

  return {
    nights,
    total: hasUnpricedNights ? null : total,
    hasUnpricedNights,
    breakdown,
  };
}

/**
 * Formats a compact number for calendar day cells (e.g., 2500 -> "2.5k", 850 -> "850").
 */
export function formatCompactPrice(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return "";
  }
  const num = Number(amount);
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1)}M`;
  }
  if (num >= 10000) {
    return `${Math.round(num / 1000)}k`;
  }
  if (num >= 1000) {
    const k = num / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(Math.round(num));
}

/**
 * Unified price display across Home, Properties list, Detail page, and Dashboard.
 */
export function getPropertyDisplayPrice(property, t) {
  const onRequestText = t ? t("priceOnRequest") : "Price on Request";
  const fromPrefix = t ? t("fromPrice") : "From";
  const perNightSuffix = t ? t("perNight") : "/ night";

  const rates = Array.isArray(property?.customRates)
    ? property.customRates
        .map((r) => Number(r.pricePerNight))
        .filter((n) => Number.isFinite(n) && n > 0)
    : [];

  const isRental =
    property?.prestation === "rent" ||
    property?.category === "daily-renting" ||
    property?.pricingMode === "calendar";

  if (property?.pricingMode === "on_request") {
    return {
      isOnRequest: true,
      isFromRate: false,
      amount: onRequestText,
      currency: "",
      fullText: onRequestText,
      numericValue: null,
    };
  }

  const baseNum = hasNumericPrice(property?.price) ? Number(property.price) : null;

  if (property?.pricingMode === "calendar" || (baseNum === null && rates.length > 0)) {
    const candidates = baseNum !== null ? [baseNum, ...rates] : rates;
    if (candidates.length > 0) {
      const minRate = Math.min(...candidates);
      const formatted = minRate.toLocaleString();
      return {
        isOnRequest: false,
        isFromRate: true,
        amount: `${fromPrefix} ${formatted}`,
        currency: `MAD ${perNightSuffix}`,
        fullText: `${fromPrefix} ${formatted} MAD ${perNightSuffix}`,
        numericValue: minRate,
      };
    }
    return {
      isOnRequest: true,
      isFromRate: false,
      amount: onRequestText,
      currency: "",
      fullText: onRequestText,
      numericValue: null,
    };
  }

  if (baseNum !== null) {
    const formatted = baseNum.toLocaleString();
    const currency = isRental ? `MAD ${perNightSuffix}` : "MAD";
    return {
      isOnRequest: false,
      isFromRate: false,
      amount: formatted,
      currency,
      fullText: `${formatted} ${currency}`,
      numericValue: baseNum,
    };
  }

  return {
    isOnRequest: true,
    isFromRate: false,
    amount: onRequestText,
    currency: "",
    fullText: onRequestText,
    numericValue: null,
  };
}
