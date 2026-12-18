"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import { useSelector } from "react-redux";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  MessageCircle,
  X,
} from "lucide-react";
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isBefore,
  isAfter,
  startOfDay,
  differenceInCalendarDays,
  format,
} from "date-fns";
import { translations } from "@/i18n/translations";
import { getPropertyAvailabilityAPI } from "@/services/user.service";
import {
  normalizeRateRange,
  getRateForDate,
  calculateStayPricing,
  formatCompactPrice,
} from "@/utils/propertyPricing";

const WEEKDAYS = {
  en: ["M", "T", "W", "T", "F", "S", "S"],
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  ar: ["ن", "ث", "ر", "خ", "ج", "س", "ح"],
};

function toDayStart(d) {
  const date = new Date(d);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function normalizeRange(r) {
  const s = new Date(r.startDate);
  const e = new Date(r.endDate);
  return {
    ...r,
    start: new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()),
    end: new Date(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()),
  };
}

export default function AvailabilityCalendar({
  propertyId,
  propertyTitle,
  propertyCity = "Marrakech",
  basePrice = null,
  initialBookedRanges = [],
  initialCustomRates = [],
  whatsappNumber = "212762829992",
  variant = "sidebar",
}) {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() =>
    startOfMonth(new Date())
  );
  const [bookedRanges, setBookedRanges] = useState(initialBookedRanges);
  const [customRates, setCustomRates] = useState(initialCustomRates);
  const [liveBasePrice, setLiveBasePrice] = useState(basePrice);
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [overlapWarning, setOverlapWarning] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!propertyId) return;
    getPropertyAvailabilityAPI(propertyId)
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.data?.bookedRanges)) {
          setBookedRanges(res.data.bookedRanges);
        }
        if (Array.isArray(res.data?.customRates)) {
          setCustomRates(res.data.customRates);
        }
        if (res.data?.basePrice !== undefined) {
          setLiveBasePrice(res.data.basePrice);
        }
      })
      .catch(() => {
        // Keep initial SSR ranges & rates if live refresh fails
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  useEffect(() => {
    if (!isPickerOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isPickerOpen]);

  const normalizedRanges = useMemo(
    () => (bookedRanges || []).map(normalizeRange),
    [bookedRanges]
  );

  const normalizedRates = useMemo(
    () => (customRates || []).map(normalizeRateRange),
    [customRates]
  );

  const today = useMemo(() => startOfDay(new Date()), []);

  const isDayUnavailable = (day) => {
    const d = toDayStart(day);
    return normalizedRanges.some((r) => d >= r.start && d <= r.end);
  };

  const rangeHasConflict = (start, end) => {
    const days = eachDayOfInterval({ start, end });
    return days.some((d) => isDayUnavailable(d));
  };

  const handleDayClick = (day) => {
    setOverlapWarning("");
    if (isBefore(day, today) || isDayUnavailable(day)) return;

    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(day);
      setCheckOut(null);
      return;
    }

    if (isBefore(day, checkIn) || isSameDay(day, checkIn)) {
      setCheckIn(day);
      setCheckOut(null);
      return;
    }

    if (rangeHasConflict(checkIn, day)) {
      setOverlapWarning(t("calendarOverlapError"));
      return;
    }

    setCheckOut(day);
    setIsPickerOpen(false);
  };

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [currentMonth]);

  const nights =
    checkIn && checkOut ? differenceInCalendarDays(checkOut, checkIn) : 0;

  const stayPricing = useMemo(
    () => calculateStayPricing(checkIn, checkOut, normalizedRates, liveBasePrice),
    [checkIn, checkOut, normalizedRates, liveBasePrice]
  );

  const dateLocale =
    language === "ar" ? "ar-MA" : language === "fr" ? "fr-FR" : "en-US";

  const monthHeading = currentMonth.toLocaleDateString(dateLocale, {
    month: "long",
    year: "numeric",
  });

  const shortDate = (d) =>
    d.toLocaleDateString(dateLocale, {
      day: "2-digit",
      month: "short",
    });

  const whatsappHref = useMemo(() => {
    if (!checkIn || !checkOut) return "#";
    const fromStr = format(checkIn, "yyyy-MM-dd");
    const toStr = format(checkOut, "yyyy-MM-dd");
    const totalPart =
      stayPricing.total !== null
        ? ` — ${stayPricing.total.toLocaleString()} MAD`
        : " — Price on request";
    const msg = `Hello Dawn Estate, I would like to book "${propertyTitle}" (${propertyCity}) from ${fromStr} to ${toStr} (${nights} ${
      nights === 1 ? "night" : "nights"
    }${totalPart}).`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }, [
    checkIn,
    checkOut,
    propertyTitle,
    propertyCity,
    nights,
    stayPricing.total,
    whatsappNumber,
  ]);

  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";
  const surfaceClass = isDark ? "bg-[#151515]" : "bg-[#F5F2EC]";
  const popoverBg = isDark
    ? "bg-[#101010] border-white/15 text-white"
    : "bg-[#FCFAF6] border-[#DED6C9] text-[#29251F]";

  const isSidebar = variant === "sidebar";

  return (
    <div
      ref={containerRef}
      dir={isRTL ? "rtl" : "ltr"}
      className={isSidebar ? "space-y-4" : "border p-8 space-y-6"}
      style={{ "--brand-gold": gold }}
    >
      {/* Subtle Label */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-2 text-[10px] tracking-[0.35em] uppercase font-semibold"
          style={{ color: gold }}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          {t("calendarSelectDatesBtn")}
        </span>
        {(checkIn || checkOut) && (
          <button
            type="button"
            onClick={() => {
              setCheckIn(null);
              setCheckOut(null);
              setOverlapWarning("");
            }}
            className={`inline-flex items-center gap-1 text-[9px] uppercase tracking-widest ${mutedClass} hover:text-[var(--brand-gold)] cursor-pointer`}
          >
            <X className="w-3 h-3" />
            {t("calendarClearDates")}
          </button>
        )}
      </div>

      {/* Modern Split Check-In / Check-Out Pill */}
      <div className="relative">
        <div
          className={`grid grid-cols-2 rounded-xl overflow-hidden border transition-all ${
            isPickerOpen ? "border-[var(--brand-gold)] shadow-sm" : borderClass
          } ${surfaceClass}`}
        >
          <button
            type="button"
            onClick={() => setIsPickerOpen((open) => !open)}
            className={`px-4 py-3.5 text-left transition-colors cursor-pointer border-r ${borderClass} hover:bg-black/5 dark:hover:bg-white/5`}
          >
            <span
              className="block text-[9px] uppercase tracking-[0.25em] font-semibold mb-0.5"
              style={{ color: gold }}
            >
              {t("calendarCheckIn")}
            </span>
            <span className="block font-serif text-sm truncate">
              {checkIn ? shortDate(checkIn) : t("calendarSelectDate")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsPickerOpen((open) => !open)}
            className="px-4 py-3.5 text-left transition-colors cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
          >
            <span
              className="block text-[9px] uppercase tracking-[0.25em] font-semibold mb-0.5"
              style={{ color: gold }}
            >
              {t("calendarCheckOut")}
            </span>
            <span className="block font-serif text-sm truncate">
              {checkOut ? shortDate(checkOut) : t("calendarSelectDate")}
            </span>
          </button>
        </div>

        {/* Sleek Collapsible Calendar Popover */}
        {isPickerOpen && (
          <div
            className={`mt-2.5 rounded-xl border p-4 space-y-3.5 shadow-2xl ${popoverBg}`}
          >
            {/* Month Header */}
            <div
              className={`flex items-center justify-between pb-2.5 border-b ${borderClass}`}
            >
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
              >
                <ChevronLeft
                  className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                />
              </button>

              <h4 className="text-sm font-serif capitalize">{monthHeading}</h4>

              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {/* Compact Day Grid */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {(WEEKDAYS[language] || WEEKDAYS.en).map((w, idx) => (
                <div
                  key={`${w}-${idx}`}
                  className={`text-[9px] uppercase tracking-wider py-1 font-medium ${mutedClass}`}
                >
                  {w}
                </div>
              ))}

              {calendarDays.map((day) => {
                const inMonth = isSameMonth(day, currentMonth);
                const isPast = isBefore(day, today);
                const unavailable = isDayUnavailable(day);
                const disabled = !inMonth || isPast || unavailable;

                const isStart = checkIn && isSameDay(day, checkIn);
                const isEnd = checkOut && isSameDay(day, checkOut);
                const isInRange =
                  checkIn &&
                  checkOut &&
                  isAfter(day, checkIn) &&
                  isBefore(day, checkOut);

                const dayRate = getRateForDate(
                  day,
                  normalizedRates,
                  liveBasePrice
                );

                let cellStyle = "";
                if (!inMonth) {
                  cellStyle = "opacity-0 pointer-events-none border-transparent";
                } else if (isPast || unavailable) {
                  // Booked & blocked days silently disabled and never highlighted
                  cellStyle =
                    "opacity-20 border-transparent cursor-not-allowed pointer-events-none";
                } else if (isStart || isEnd) {
                  cellStyle = "text-white font-bold cursor-pointer";
                } else if (isInRange) {
                  cellStyle = isDark
                    ? "bg-[#B6A17E]/25 border-[#B6A17E]/50 text-white cursor-pointer"
                    : "bg-[#927750]/20 border-[#927750]/50 text-[#29251F] cursor-pointer";
                } else {
                  cellStyle = isDark
                    ? "border-white/10 hover:border-[#B6A17E] text-white cursor-pointer"
                    : "border-[#E5DED2] hover:border-[#927750] text-[#29251F] cursor-pointer";
                }

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleDayClick(day)}
                    style={
                      isStart || isEnd
                        ? { backgroundColor: gold, borderColor: gold }
                        : undefined
                    }
                    className={`h-10 rounded-lg border text-[11px] transition-all flex flex-col items-center justify-center leading-none ${cellStyle}`}
                  >
                    <span>{format(day, "d")}</span>
                    {!disabled && dayRate.price !== null && (
                      <span
                        className={`text-[8px] mt-1 tracking-tight ${
                          isStart || isEnd
                            ? "text-white/90"
                            : dayRate.isCustom
                            ? "font-semibold"
                            : mutedClass
                        }`}
                        style={
                          !(isStart || isEnd) && dayRate.isCustom
                            ? { color: gold }
                            : undefined
                        }
                      >
                        {formatCompactPrice(dayRate.price)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Overlap Warning */}
      {overlapWarning && (
        <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-400 text-[11px]">
          {overlapWarning}
        </div>
      )}

      {/* Calculated Full Stay Total + Instant Book CTA */}
      {checkIn && checkOut && (
        <div
          className={`rounded-xl border p-4 space-y-3.5 ${borderClass} ${surfaceClass}`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className={`text-[10px] uppercase tracking-[0.2em] ${mutedClass}`}>
              {t("calendarFullStayPrice")} · {nights}{" "}
              {nights === 1 ? t("calendarNight") : t("calendarNights")}
            </span>
            <span
              className="text-lg font-serif font-semibold whitespace-nowrap"
              style={{ color: gold }}
            >
              {stayPricing.total !== null
                ? `${stayPricing.total.toLocaleString()} MAD`
                : t("priceOnRequest")}
            </span>
          </div>

          {stayPricing.hasUnpricedNights && (
            <p className={`text-[11px] leading-snug ${mutedClass}`}>
              {t("calendarSomeNightsOnRequest")}
            </p>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 rounded-xl text-white text-[10px] tracking-[0.35em] uppercase font-bold transition-opacity hover:opacity-90 flex items-center justify-center gap-2.5 shadow-md"
            style={{ backgroundColor: gold }}
          >
            <MessageCircle className="w-4 h-4" />
            {t("calendarRequestDates")}
          </a>
        </div>
      )}
    </div>
  );
}
