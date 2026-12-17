"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Loader2,
  Plus,
  Trash2,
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
  differenceInCalendarDays,
  format,
} from "date-fns";
import {
  getPropertyByIdAPI,
  addBookedRangeAPI,
  removeBookedRangeAPI,
  addCustomRateAPI,
  removeCustomRateAPI,
} from "@/services/user.service";
import { translations } from "@/i18n/translations";
import {
  normalizeRateRange,
  getRateForDate,
  formatCompactPrice,
} from "@/utils/propertyPricing";

const WEEKDAYS = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  fr: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  ar: ["إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد"],
};

function normalizeRange(r) {
  const s = new Date(r.startDate);
  const e = new Date(r.endDate);
  return {
    ...r,
    start: new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()),
    end: new Date(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()),
  };
}

export default function PropertyCalendarCMS({ propertyId, onBack }) {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("pricing");
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));

  const [form, setForm] = useState({
    startDate: "",
    endDate: "",
    type: "booked",
    guestName: "",
    notes: "",
  });

  const [rateForm, setRateForm] = useState({
    startDate: "",
    endDate: "",
    pricePerNight: "",
    label: "",
  });

  const loadProperty = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPropertyByIdAPI(propertyId);
      setProperty(res.data || null);
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  useEffect(() => {
    if (propertyId) loadProperty();
  }, [propertyId, loadProperty]);

  const normalizedRanges = useMemo(
    () => (property?.bookedRanges || []).map(normalizeRange),
    [property]
  );

  const normalizedRates = useMemo(
    () => (property?.customRates || []).map(normalizeRateRange),
    [property]
  );

  const getDayBooking = (day) => {
    const d = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    return normalizedRanges.find((r) => d >= r.start && d <= r.end) || null;
  };

  const activeStartStr =
    activeTab === "pricing" ? rateForm.startDate : form.startDate;
  const activeEndStr =
    activeTab === "pricing" ? rateForm.endDate : form.endDate;

  const selectedStart = useMemo(
    () => (activeStartStr ? new Date(`${activeStartStr}T00:00:00`) : null),
    [activeStartStr]
  );
  const selectedEnd = useMemo(
    () => (activeEndStr ? new Date(`${activeEndStr}T00:00:00`) : null),
    [activeEndStr]
  );

  const handleDayClick = (day) => {
    if (activeTab === "availability" && getDayBooking(day)) return;
    const iso = format(day, "yyyy-MM-dd");
    const setter = activeTab === "pricing" ? setRateForm : setForm;
    if (!selectedStart || (selectedStart && selectedEnd)) {
      setter((prev) => ({ ...prev, startDate: iso, endDate: "" }));
    } else if (isBefore(day, selectedStart)) {
      setter((prev) => ({ ...prev, startDate: iso, endDate: "" }));
    } else {
      setter((prev) => ({ ...prev, endDate: iso }));
    }
  };

  const handleAddRate = async (e) => {
    e.preventDefault();
    const start = rateForm.startDate;
    const end = rateForm.endDate || rateForm.startDate;
    if (!start) {
      toast.error("Start date is required.");
      return;
    }
    if (!rateForm.pricePerNight || Number(rateForm.pricePerNight) < 0) {
      toast.error("Please enter a valid nightly price.");
      return;
    }

    setSaving(true);
    try {
      const res = await addCustomRateAPI(propertyId, {
        startDate: start,
        endDate: end,
        pricePerNight: Number(rateForm.pricePerNight),
        label: rateForm.label,
      });
      setProperty((prev) =>
        prev
          ? {
              ...prev,
              customRates: res.data?.customRates || [],
              pricingMode: res.data?.pricingMode || prev.pricingMode,
            }
          : prev
      );
      setRateForm({
        startDate: "",
        endDate: "",
        pricePerNight: "",
        label: "",
      });
      toast.success(t("calendarRateAdded"));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRate = async (rateId) => {
    if (!window.confirm(t("calendarConfirmRemoveRate"))) return;
    try {
      const res = await removeCustomRateAPI(propertyId, rateId);
      setProperty((prev) =>
        prev ? { ...prev, customRates: res.data?.customRates || [] } : prev
      );
      toast.info(t("calendarRateRemoved"));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const handleAddRange = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate) {
      toast.error("Start and end dates are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await addBookedRangeAPI(propertyId, form);
      setProperty((prev) =>
        prev ? { ...prev, bookedRanges: res.data?.bookedRanges || [] } : prev
      );
      setForm({
        startDate: "",
        endDate: "",
        type: "booked",
        guestName: "",
        notes: "",
      });
      toast.success(t("calendarRangeAdded"));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveRange = async (rangeId) => {
    if (!window.confirm(t("calendarConfirmRemove"))) return;
    try {
      const res = await removeBookedRangeAPI(propertyId, rangeId);
      setProperty((prev) =>
        prev ? { ...prev, bookedRanges: res.data?.bookedRanges || [] } : prev
      );
      toast.info(t("calendarRangeRemoved"));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [currentMonth]);

  const dateLocale =
    language === "ar" ? "ar-MA" : language === "fr" ? "fr-FR" : "en-US";
  const monthHeading = currentMonth.toLocaleDateString(dateLocale, {
    month: "long",
    year: "numeric",
  });

  const cardClass = isDark
    ? "bg-[#101010] border-white/10 text-white"
    : "bg-[#FCFAF6] border-[#E5DED2] text-[#29251F]";
  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";
  const inputClass = `w-full h-12 px-4 border text-xs tracking-wider outline-none focus:border-[var(--brand-gold)] ${
    isDark
      ? "bg-[#151515] border-white/10 text-white placeholder:text-white/25"
      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F] placeholder:text-[#A39A8D]"
  }`;

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: gold }} />
        <span className={`text-[10px] uppercase tracking-[0.3em] ${mutedClass}`}>
          {t("loading")}
        </span>
      </div>
    );
  }

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="max-w-6xl mx-auto space-y-8 pb-12"
      style={{ "--brand-gold": gold }}
    >
      {/* Top Bar */}
      <div className={`flex flex-wrap items-end justify-between gap-4 pb-6 border-b ${borderClass}`}>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] ${mutedClass} hover:text-[var(--brand-gold)] cursor-pointer`}
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
            {t("calendarBackToList")}
          </button>
          <h2 className="text-3xl font-serif">{t("calendarManageTitle")}</h2>
          <p className={`text-xs tracking-wider font-light ${mutedClass}`}>
            {property?.title} · {t("calendarManageSubtitle")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Calendar Preview */}
        <div className={`lg:col-span-7 border p-6 md:p-8 space-y-6 ${cardClass}`}>
          <div className={`flex items-center justify-between pb-4 border-b ${borderClass}`}>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              className={`p-2 border ${borderClass} hover:border-[var(--brand-gold)] cursor-pointer`}
            >
              <ChevronLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            </button>
            <h3 className="text-lg font-serif capitalize">{monthHeading}</h3>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className={`p-2 border ${borderClass} hover:border-[var(--brand-gold)] cursor-pointer`}
            >
              <ChevronRight className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            </button>
          </div>

          <p className={`text-[11px] ${mutedClass}`}>{t("calendarClickTip")}</p>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {(WEEKDAYS[language] || WEEKDAYS.en).map((w) => (
              <div
                key={w}
                className={`text-[10px] uppercase tracking-widest py-2 ${mutedClass}`}
              >
                {w}
              </div>
            ))}

            {calendarDays.map((day) => {
              const inMonth = isSameMonth(day, currentMonth);
              const booking = getDayBooking(day);
              const dayRate = getRateForDate(day, normalizedRates, property?.price);
              const isBooked = booking?.type === "booked";
              const isBlocked = booking?.type === "blocked";
              const isStart = selectedStart && isSameDay(day, selectedStart);
              const isEnd = selectedEnd && isSameDay(day, selectedEnd);
              const isInRange =
                selectedStart &&
                selectedEnd &&
                isAfter(day, selectedStart) &&
                isBefore(day, selectedEnd);

              let cellClass = "";
              if (!inMonth) {
                cellClass = "opacity-20 border-transparent cursor-default";
              } else if (isStart || isEnd) {
                cellClass = "text-white font-bold cursor-pointer";
              } else if (isInRange) {
                cellClass = isDark
                  ? "bg-[#B6A17E]/25 border-[#B6A17E]/50 text-white cursor-pointer"
                  : "bg-[#927750]/20 border-[#927750]/50 text-[#29251F] cursor-pointer";
              } else if (isBooked) {
                cellClass =
                  "bg-red-600/20 border-red-500/40 text-red-400 " +
                  (activeTab === "availability" ? "cursor-not-allowed" : "cursor-pointer");
              } else if (isBlocked) {
                cellClass =
                  "bg-amber-600/20 border-amber-500/40 text-amber-500 " +
                  (activeTab === "availability" ? "cursor-not-allowed" : "cursor-pointer");
              } else if (dayRate.isCustom) {
                cellClass = isDark
                  ? "border-[#B6A17E]/50 bg-[#B6A17E]/10 hover:border-[#B6A17E] cursor-pointer"
                  : "border-[#927750]/50 bg-[#927750]/10 hover:border-[#927750] cursor-pointer";
              } else {
                cellClass = isDark
                  ? "border-white/10 hover:border-[#B6A17E] cursor-pointer"
                  : "border-[#DED6C9] hover:border-[#927750] cursor-pointer";
              }

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={!inMonth || (activeTab === "availability" && Boolean(booking))}
                  onClick={() => handleDayClick(day)}
                  title={dayRate.label ? `${dayRate.label}: ${dayRate.price?.toLocaleString()} MAD` : undefined}
                  style={
                    isStart || isEnd
                      ? { backgroundColor: gold, borderColor: gold }
                      : undefined
                  }
                  className={`h-14 border text-xs transition-all flex flex-col items-center justify-center leading-tight ${cellClass}`}
                >
                  <span>{format(day, "d")}</span>
                  {inMonth && dayRate.price !== null && (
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

          <div className={`flex flex-wrap gap-5 pt-4 border-t text-[10px] uppercase tracking-widest ${borderClass} ${mutedClass}`}>
            <span className="inline-flex items-center gap-2">
              <span className={`w-3 h-3 border ${borderClass}`} />
              {t("calendarAvailable")}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 border" style={{ borderColor: gold, backgroundColor: `${gold}25` }} />
              {t("calendarRatesTab")}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 bg-red-600/30 border border-red-500/50" />
              {t("calendarBooked")}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 bg-amber-600/30 border border-amber-500/50" />
              {t("calendarBlocked")}
            </span>
          </div>
        </div>

        {/* Right: Tabbed Form (Calendar Pricing / Availability) */}
        <div className={`lg:col-span-5 border p-6 md:p-8 space-y-6 ${cardClass}`}>
          <div className={`grid grid-cols-2 border ${borderClass}`}>
            <button
              type="button"
              onClick={() => setActiveTab("pricing")}
              className={`py-3 text-[10px] uppercase tracking-[0.2em] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "pricing" ? "text-white" : mutedClass
              }`}
              style={
                activeTab === "pricing" ? { backgroundColor: gold } : undefined
              }
            >
              <DollarSign className="w-3.5 h-3.5" />
              {t("calendarRatesTab")}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("availability")}
              className={`py-3 text-[10px] uppercase tracking-[0.2em] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "availability" ? "text-white" : mutedClass
              }`}
              style={
                activeTab === "availability" ? { backgroundColor: gold } : undefined
              }
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              {t("calendarAvailabilityTab")}
            </button>
          </div>

          {activeTab === "pricing" ? (
            <form onSubmit={handleAddRate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                    {t("calendarStartDate")}
                  </label>
                  <input
                    type="date"
                    required
                    value={rateForm.startDate}
                    onChange={(e) =>
                      setRateForm((p) => ({ ...p, startDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                    {t("calendarEndDate")}
                  </label>
                  <input
                    type="date"
                    min={rateForm.startDate || undefined}
                    value={rateForm.endDate}
                    onChange={(e) =>
                      setRateForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                  {t("calendarRatePriceLabel")}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={rateForm.pricePerNight}
                  onChange={(e) =>
                    setRateForm((p) => ({ ...p, pricePerNight: e.target.value }))
                  }
                  placeholder="3500"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                  {t("calendarRateLabelField")}
                </label>
                <input
                  type="text"
                  value={rateForm.label}
                  onChange={(e) =>
                    setRateForm((p) => ({ ...p, label: e.target.value }))
                  }
                  placeholder={t("calendarRateLabelPlaceholder")}
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 text-white text-[10px] uppercase tracking-[0.35em] font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: gold }}
              >
                <Plus className="w-4 h-4" />
                {saving ? t("adminsSaving") : t("calendarAddRateBtn")}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddRange} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                    {t("calendarStartDate")}
                  </label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, startDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                    {t("calendarEndDate")}
                  </label>
                  <input
                    type="date"
                    required
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                  {t("calendarRangeType")}
                </label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, type: e.target.value }))
                  }
                  className={inputClass}
                >
                  <option value="booked">{t("calendarBooked")}</option>
                  <option value="blocked">{t("calendarBlocked")}</option>
                </select>
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                  {t("calendarGuestName")}
                </label>
                <input
                  type="text"
                  value={form.guestName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, guestName: e.target.value }))
                  }
                  placeholder={t("calendarGuestPlaceholder")}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-widest mb-2 ${mutedClass}`}>
                  {t("calendarNotes")}
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  placeholder={t("calendarNotesPlaceholder")}
                  className={`w-full border p-3 text-xs outline-none focus:border-[var(--brand-gold)] ${
                    isDark
                      ? "bg-[#151515] border-white/10 text-white"
                      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F]"
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 text-white text-[10px] uppercase tracking-[0.35em] font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: gold }}
              >
                <Plus className="w-4 h-4" />
                {saving ? t("adminsSaving") : t("calendarSaveRange")}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Saved Custom Rates List */}
      <div className={`border p-6 md:p-8 space-y-5 ${cardClass}`}>
        <h3 className="text-xl font-serif">{t("calendarRatesListTitle")}</h3>

        {normalizedRates.length === 0 ? (
          <p className={`text-xs py-6 ${mutedClass}`}>{t("calendarNoRates")}</p>
        ) : (
          <div className={`divide-y ${isDark ? "divide-white/10" : "divide-[#E5DED2]"}`}>
            {normalizedRates.map((rate) => {
              const daysCount =
                differenceInCalendarDays(rate.end, rate.start) + 1;
              return (
                <div
                  key={rate._id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className="px-2.5 py-1 border text-[10px] uppercase tracking-widest font-bold"
                        style={{
                          borderColor: `${gold}70`,
                          backgroundColor: `${gold}18`,
                          color: gold,
                        }}
                      >
                        {rate.pricePerNight.toLocaleString()} MAD {t("perNight")}
                      </span>
                      <span className="font-serif text-base">
                        {rate.start.toLocaleDateString(dateLocale)} →{" "}
                        {rate.end.toLocaleDateString(dateLocale)}
                      </span>
                      <span className={`text-xs ${mutedClass}`}>
                        ({daysCount}{" "}
                        {daysCount === 1 ? t("calendarNight") : t("calendarNights")})
                      </span>
                    </div>
                    {rate.label && (
                      <p className={`text-xs ${mutedClass}`}>{rate.label}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveRate(rate._id)}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-500/35 text-red-400 hover:bg-red-500/10 text-[10px] uppercase tracking-widest cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t("delete")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Ranges List */}
      <div className={`border p-6 md:p-8 space-y-5 ${cardClass}`}>
        <h3 className="text-xl font-serif">{t("calendarSavedRanges")}</h3>

        {normalizedRanges.length === 0 ? (
          <p className={`text-xs py-6 ${mutedClass}`}>{t("calendarNoRanges")}</p>
        ) : (
          <div className={`divide-y ${isDark ? "divide-white/10" : "divide-[#E5DED2]"}`}>
            {normalizedRanges.map((range) => {
              const nights = Math.max(
                1,
                differenceInCalendarDays(range.end, range.start)
              );
              const isBooked = range.type === "booked";
              return (
                <div
                  key={range._id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className={`px-2.5 py-1 border text-[9px] uppercase tracking-widest font-semibold ${
                          isBooked
                            ? "border-red-500/40 bg-red-500/10 text-red-400"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-500"
                        }`}
                      >
                        {isBooked ? t("calendarBooked") : t("calendarBlocked")}
                      </span>
                      <span className="font-serif text-base">
                        {range.start.toLocaleDateString(dateLocale)} →{" "}
                        {range.end.toLocaleDateString(dateLocale)}
                      </span>
                      <span className={`text-xs ${mutedClass}`}>
                        ({nights}{" "}
                        {nights === 1 ? t("calendarNight") : t("calendarNights")})
                      </span>
                    </div>
                    {(range.guestName || range.notes) && (
                      <p className={`text-xs ${mutedClass}`}>
                        {[range.guestName, range.notes]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveRange(range._id)}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-500/35 text-red-400 hover:bg-red-500/10 text-[10px] uppercase tracking-widest cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t("delete")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
