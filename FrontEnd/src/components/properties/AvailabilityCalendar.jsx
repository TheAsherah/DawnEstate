"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  fr: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  ar: ["إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد"],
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
}) {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [bookedRanges, setBookedRanges] = useState(initialBookedRanges);
  const [customRates, setCustomRates] = useState(initialCustomRates);
  const [liveBasePrice, setLiveBasePrice] = useState(basePrice);
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [overlapWarning, setOverlapWarning] = useState("");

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
        // Keep initial SSR booked ranges / rates if live refresh fails
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  const normalizedRanges = useMemo(
    () => (bookedRanges || []).map(normalizeRange),
    [bookedRanges]
  );

  const normalizedRates = useMemo(
    () => (customRates || []).map(normalizeRateRange),
    [customRates]
  );

  const today = useMemo(() => startOfDay(new Date()), []);

  const getDayBooking = (day) => {
    const d = toDayStart(day);
    return normalizedRanges.find((r) => d >= r.start && d <= r.end) || null;
  };

  const rangeHasConflict = (start, end) => {
    const days = eachDayOfInterval({ start, end });
    return days.some((d) => Boolean(getDayBooking(d)));
  };

  const handleDayClick = (day) => {
    setOverlapWarning("");
    if (isBefore(day, today) || getDayBooking(day)) return;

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

  const whatsappHref = useMemo(() => {
    if (!checkIn || !checkOut) return "#";
    const fromStr = format(checkIn, "yyyy-MM-dd");
    const toStr = format(checkOut, "yyyy-MM-dd");
    const totalPart =
      stayPricing.total !== null
        ? ` — Estimated total: ${stayPricing.total.toLocaleString()} MAD`
        : " — Price on request";
    const msg = `Hello Dawn Estate, I would like to book "${propertyTitle}" (${propertyCity}) from ${fromStr} to ${toStr} (${nights} ${
      nights === 1 ? "night" : "nights"
    }${totalPart}).`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }, [checkIn, checkOut, propertyTitle, propertyCity, nights, stayPricing.total, whatsappNumber]);

  const cardClass = isDark
    ? "bg-[#101010] border-white/10 text-white"
    : "bg-[#FCFAF6] border-[#E5DED2] text-[#29251F]";
  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className={`border p-8 md:p-10 space-y-8 ${cardClass}`}
      style={{ "--brand-gold": gold }}
    >
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3" style={{ color: gold }}>
          <CalendarIcon className="w-4 h-4" />
          <span className="text-[10px] tracking-[0.4em] uppercase font-semibold">
            {t("calendarTitle")}
          </span>
        </div>
        <h3 className="text-2xl md:text-3xl font-serif">{t("calendarTitle")}</h3>
        <p className={`text-xs tracking-wider font-light ${mutedClass}`}>
          {t("calendarSubtitle")}
        </p>
      </div>

      {/* Month Switcher */}
      <div className={`flex items-center justify-between pb-4 border-b ${borderClass}`}>
        <button
          type="button"
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          aria-label="Previous month"
          className={`p-2.5 border transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
        >
          <ChevronLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
        </button>

        <h4 className="text-lg font-serif capitalize">{monthHeading}</h4>

        <button
          type="button"
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          aria-label="Next month"
          className={`p-2.5 border transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
        >
          <ChevronRight className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {(WEEKDAYS[language] || WEEKDAYS.en).map((w) => (
          <div
            key={w}
            className={`text-[10px] uppercase tracking-widest py-2 font-medium ${mutedClass}`}
          >
            {w}
          </div>
        ))}

        {/* Day Cells */}
        {calendarDays.map((day) => {
          const inMonth = isSameMonth(day, currentMonth);
          const isPast = isBefore(day, today);
          const booking = getDayBooking(day);
          const isBooked = booking?.type === "booked";
          const isBlocked = booking?.type === "blocked";
          const isStart = checkIn && isSameDay(day, checkIn);
          const isEnd = checkOut && isSameDay(day, checkOut);
          const isInRange =
            checkIn &&
            checkOut &&
            isAfter(day, checkIn) &&
            isBefore(day, checkOut);

          const disabled = isPast || Boolean(booking) || !inMonth;

          let cellStyle = "";
          if (!inMonth) {
            cellStyle = "opacity-20 cursor-default border-transparent";
          } else if (isBooked) {
            cellStyle =
              "bg-red-600/20 border-red-500/40 text-red-400 line-through cursor-not-allowed";
          } else if (isBlocked) {
            cellStyle =
              "bg-amber-600/20 border-amber-500/40 text-amber-500 line-through cursor-not-allowed";
          } else if (isPast) {
            cellStyle = "opacity-30 cursor-not-allowed border-transparent";
          } else if (isStart || isEnd) {
            cellStyle = "text-white font-bold cursor-pointer";
          } else if (isInRange) {
            cellStyle = isDark
              ? "bg-[#B6A17E]/25 border-[#B6A17E]/50 text-white cursor-pointer"
              : "bg-[#927750]/20 border-[#927750]/50 text-[#29251F] cursor-pointer";
          } else {
            cellStyle = isDark
              ? "border-white/10 hover:border-[#B6A17E] text-white cursor-pointer"
              : "border-[#DED6C9] hover:border-[#927750] text-[#29251F] cursor-pointer";
          }

          const dayRate = getRateForDate(day, normalizedRates, liveBasePrice);

          return (
            <button
              key={day.toISOString()}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(day)}
              title={
                inMonth && !booking && dayRate.price !== null
                  ? `${dayRate.label ? `${dayRate.label} · ` : ""}${dayRate.price.toLocaleString()} MAD`
                  : undefined
              }
              style={
                isStart || isEnd
                  ? { backgroundColor: gold, borderColor: gold }
                  : undefined
              }
              className={`h-12 sm:h-14 border text-xs transition-all flex flex-col items-center justify-center leading-tight ${cellStyle}`}
            >
              <span>{format(day, "d")}</span>
              {inMonth && !isPast && !booking && dayRate.price !== null && (
                <span
                  className={`text-[9px] mt-0.5 tracking-tight ${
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

      {/* Legend */}
      <div
        className={`flex flex-wrap items-center gap-6 pt-4 border-t text-[10px] uppercase tracking-widest ${borderClass} ${mutedClass}`}
      >
        <span className="inline-flex items-center gap-2">
          <span className={`w-3 h-3 border ${borderClass}`} />
          {t("calendarAvailable")}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-red-600/30 border border-red-500/50" />
          {t("calendarBooked")}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-amber-600/30 border border-amber-500/50" />
          {t("calendarBlocked")}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3" style={{ backgroundColor: gold }} />
          {t("calendarSelected")}
        </span>
      </div>

      {/* Overlap Warning */}
      {overlapWarning && (
        <div className="p-4 border border-red-500/40 bg-red-500/10 text-red-400 text-xs">
          {overlapWarning}
        </div>
      )}

      {/* Selected Summary + WhatsApp Inquiry */}
      {checkIn && (
        <div className={`border p-6 space-y-5 ${borderClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <span className={`block text-[9px] uppercase tracking-widest ${mutedClass}`}>
                  {t("calendarCheckIn")}
                </span>
                <span className="font-serif text-base">
                  {checkIn.toLocaleDateString(dateLocale)}
                </span>
              </div>
              {checkOut && (
                <>
                  <div>
                    <span className={`block text-[9px] uppercase tracking-widest ${mutedClass}`}>
                      {t("calendarCheckOut")}
                    </span>
                    <span className="font-serif text-base">
                      {checkOut.toLocaleDateString(dateLocale)}
                    </span>
                  </div>
                  <div>
                    <span className={`block text-[9px] uppercase tracking-widest ${mutedClass}`}>
                      {nights === 1 ? t("calendarNight") : t("calendarNights")}
                    </span>
                    <span
                      className="font-serif text-base font-semibold"
                      style={{ color: gold }}
                    >
                      {nights}
                    </span>
                  </div>
                  <div>
                    <span className={`block text-[9px] uppercase tracking-widest ${mutedClass}`}>
                      {t("calendarEstimatedTotal")}
                    </span>
                    <span
                      className="font-serif text-base font-semibold"
                      style={{ color: gold }}
                    >
                      {stayPricing.total !== null
                        ? `${stayPricing.total.toLocaleString()} MAD`
                        : t("priceOnRequest")}
                    </span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCheckIn(null);
                setCheckOut(null);
                setOverlapWarning("");
              }}
              className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest ${mutedClass} hover:text-[var(--brand-gold)] cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
              {t("calendarClearDates")}
            </button>
          </div>

          {checkOut && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="w-full py-4 text-white text-[10px] tracking-[0.4em] uppercase font-bold transition-opacity hover:opacity-90 flex items-center justify-center gap-3"
              style={{ backgroundColor: gold }}
            >
              <MessageCircle className="w-4 h-4" />
              {t("calendarRequestDates")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
