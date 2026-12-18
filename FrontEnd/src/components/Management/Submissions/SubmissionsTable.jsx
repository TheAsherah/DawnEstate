"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Search,
  RefreshCw,
  Trash2,
  Eye,
  X,
  Phone,
  Mail,
  Home,
  KeyRound,
  Loader2,
  Save,
  MapPin,
} from "lucide-react";
import {
  getRentalSubmissionsAPI,
  updateSubmissionStatusAPI,
  deleteSubmissionAPI,
} from "@/services/rental.service";
import { translations } from "@/i18n/translations";

const STATUS_VALUES = [
  "Nouveau",
  "En cours de traitement",
  "Contacté",
  "Clôturé",
];

export default function SubmissionsTable() {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const statusLabel = (val) => {
    const map = {
      Nouveau: t("leadsStatusNew"),
      "En cours de traitement": t("leadsStatusInProgress"),
      Contacté: t("leadsStatusContacted"),
      Clôturé: t("leadsStatusClosed"),
    };
    return map[val] || val;
  };

  const translateOption = (val) => {
    const map = {
      Vente: t("wizardTxSale"),
      "Location longue durée": t("wizardTxLongRent"),
      "Location saisonnière": t("wizardTxSeasonalRent"),
      Villa: t("wizardTypeVilla"),
      Riad: t("wizardTypeRiad"),
      Appartement: t("wizardTypeApartment"),
      Maison: t("wizardTypeHouse"),
      Studio: t("wizardTypeStudio"),
      Terrain: t("wizardTypeLand"),
      Autre: t("wizardTypeOther"),
      "Plus que 5": t("wizardBedroomsMore5"),
      "Quelques semaines": t("wizardAvailWeeks"),
      "Quelques mois": t("wizardAvailMonths"),
      "Presque toute l'année": t("wizardAvailYear"),
      Oui: t("yes"),
      Non: t("no"),
      Intégrale: t("wizardServiceFull"),
      Partielle: t("wizardServicePartial"),
      Piscine: t("wizardAmenityPool"),
      Jacuzzi: t("wizardAmenityJacuzzi"),
      Jardin: t("wizardAmenityGarden"),
      Parking: t("wizardAmenityParking"),
      Climatisation: t("wizardAmenityAC"),
      Ascenseur: t("wizardAmenityElevator"),
      "Sécurité 24/7": t("wizardAmenitySecurity"),
      "Terrasse / Rooftop": t("wizardAmenityRooftop"),
      Meublé: t("wizardAmenityFurnished"),
      Autres: t("wizardAmenityOther"),
    };
    return map[val] || val;
  };

  const requestTypeTabs = [
    { id: "all", label: t("leadsTabAll") },
    { id: "property-listing", label: t("leadsTabListing") },
    { id: "property-management", label: t("leadsTabManagement") },
  ];

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestTypeFilter, setRequestTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRentalSubmissionsAPI({
        requestType: requestTypeFilter,
        status: statusFilter,
        search,
      });
      setSubmissions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestTypeFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSubmissions();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadSubmissions]);

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      const res = await updateSubmissionStatusAPI(id, { status: newStatus });
      const updated = res.data?.submission;
      setSubmissions((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, status: updated?.status || newStatus }
            : item
        )
      );
      if (selectedLead?._id === id) {
        setSelectedLead((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      toast.success(`${t("leadsStatusUpdated")}: ${statusLabel(newStatus)}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedLead) return;
    setSavingNotes(true);
    try {
      await updateSubmissionStatusAPI(selectedLead._id, {
        status: selectedLead.status,
        notes: notesDraft,
      });
      setSubmissions((prev) =>
        prev.map((item) =>
          item._id === selectedLead._id ? { ...item, notes: notesDraft } : item
        )
      );
      setSelectedLead((prev) => (prev ? { ...prev, notes: notesDraft } : null));
      toast.success(t("leadsNotesSaved"));
    } catch {
      toast.error(t("error"));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("leadsConfirmDelete"))) return;
    try {
      await deleteSubmissionAPI(id);
      setSubmissions((prev) => prev.filter((item) => item._id !== id));
      if (selectedLead?._id === id) setSelectedLead(null);
      toast.info(t("leadsDeleted"));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const counts = STATUS_VALUES.reduce((acc, st) => {
    acc[st] = submissions.filter((s) => s.status === st).length;
    return acc;
  }, {});

  const cardClass = isDark
    ? "bg-[#101010] border-white/10 text-white"
    : "bg-[#FCFAF6] border-[#E5DED2] text-[#29251F]";

  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";

  const statusStyle = (status) => {
    switch (status) {
      case "Nouveau":
        return isDark
          ? "border-[#B6A17E]/50 bg-[#B6A17E]/15 text-[#B6A17E]"
          : "border-[#927750]/50 bg-[#927750]/12 text-[#927750]";
      case "En cours de traitement":
        return "border-sky-500/40 bg-sky-500/10 text-sky-400";
      case "Contacté":
        return "border-violet-500/40 bg-violet-500/10 text-violet-400";
      case "Clôturé":
        return "border-emerald-500/40 bg-emerald-500/10 text-emerald-500";
      default:
        return borderClass;
    }
  };

  const dateLocale =
    language === "ar" ? "ar-MA" : language === "fr" ? "fr-FR" : "en-US";

  return (
    <div
      className="w-full max-w-[1400px] mx-auto space-y-8 pb-12"
      style={{ "--brand-gold": gold }}
    >
      {/* Header */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b ${borderClass}`}
      >
        <div className="space-y-1.5">
          <span
            className="text-[10px] tracking-[0.4em] uppercase font-medium block"
            style={{ color: gold }}
          >
            {t("leadsEyebrow")}
          </span>
          <h2 className="text-3xl font-serif">{t("leadsTitle")}</h2>
          <p className={`text-xs tracking-wider font-light ${mutedClass}`}>
            {t("leadsSubtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={loadSubmissions}
          className={`inline-flex items-center gap-2.5 px-5 py-3 border text-[10px] uppercase tracking-[0.3em] font-medium transition-colors cursor-pointer ${borderClass} ${mutedClass} hover:text-[var(--brand-gold)]`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {t("leadsRefresh")}
        </button>
      </div>

      {/* Track Split Selector */}
      <div className="flex flex-wrap gap-3">
        {requestTypeTabs.map((tab) => {
          const active = requestTypeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRequestTypeFilter(tab.id)}
              className={`px-6 py-3.5 border text-[10px] uppercase tracking-[0.3em] font-semibold transition-all cursor-pointer ${
                active
                  ? "text-white"
                  : `${cardClass} hover:border-[var(--brand-gold)]`
              }`}
              style={
                active
                  ? { backgroundColor: gold, borderColor: gold }
                  : undefined
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className={`p-5 border ${cardClass}`}>
          <p className={`text-[9px] uppercase tracking-[0.3em] ${mutedClass}`}>
            {t("leadsTotalShown")}
          </p>
          <p className="text-3xl font-serif mt-2">{submissions.length}</p>
        </div>
        {STATUS_VALUES.map((st) => (
          <div key={st} className={`p-5 border ${cardClass}`}>
            <p className={`text-[9px] uppercase tracking-[0.25em] truncate ${mutedClass}`}>
              {statusLabel(st)}
            </p>
            <p className="text-3xl font-serif mt-2">{counts[st] || 0}</p>
          </div>
        ))}
      </div>

      {/* Status Filter + Search */}
      <div
        className={`p-5 border flex flex-col lg:flex-row gap-4 lg:items-center justify-between ${cardClass}`}
      >
        <div className="flex flex-wrap gap-2">
          {["Tous", ...STATUS_VALUES].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-4 py-2 border text-[10px] uppercase tracking-[0.2em] font-medium transition-all cursor-pointer ${
                  active
                    ? "text-white"
                    : `${borderClass} ${mutedClass} hover:border-[var(--brand-gold)]`
                }`}
                style={
                  active
                    ? { backgroundColor: gold, borderColor: gold }
                    : undefined
                }
              >
                {st === "Tous" ? t("leadsFilterAll") : statusLabel(st)}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className={`w-4 h-4 absolute ${isRTL ? "right-3.5" : "left-3.5"} top-1/2 -translate-y-1/2 ${mutedClass}`}
          />
          <input
            type="text"
            placeholder={t("leadsSearchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`w-full h-11 ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} border text-xs tracking-wider outline-none focus:border-[var(--brand-gold)] ${
              isDark
                ? "bg-[#151515] border-white/10 text-white placeholder:text-white/30"
                : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F] placeholder:text-[#A39A8D]"
            }`}
          />
        </div>
      </div>

      {/* Submissions Table */}
      <div className={`border overflow-hidden ${cardClass}`}>
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: gold }} />
            <span className={`text-[10px] uppercase tracking-[0.3em] ${mutedClass}`}>
              {t("leadsLoading")}
            </span>
          </div>
        ) : submissions.length === 0 ? (
          <div className={`py-24 text-center text-[10px] uppercase tracking-[0.3em] ${mutedClass}`}>
            {t("leadsEmpty")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full ${isRTL ? "text-right" : "text-left"} border-collapse`}>
              <thead>
                <tr
                  className={`border-b text-[9px] uppercase tracking-[0.3em] ${
                    isDark
                      ? "bg-[#151515] border-white/10 text-white/50"
                      : "bg-[#EDE8DF] border-[#DED6C9] text-[#746E64]"
                  }`}
                >
                  <th className="py-4 px-5">{t("leadsColType")}</th>
                  <th className="py-4 px-5">{t("leadsColClient")}</th>
                  <th className="py-4 px-5">{t("leadsColProperty")}</th>
                  <th className="py-4 px-5">{t("leadsColDetails")}</th>
                  <th className="py-4 px-5">{t("leadsColStatus")}</th>
                  <th className={`py-4 px-5 ${isRTL ? "text-left" : "text-right"}`}>
                    {t("leadsColActions")}
                  </th>
                </tr>
              </thead>
              <tbody
                className={`divide-y text-xs ${
                  isDark ? "divide-white/10" : "divide-[#E5DED2]"
                }`}
              >
                {submissions.map((item) => {
                  const isListingItem = item.requestType === "property-listing";
                  const fullPhone = `${item.contact?.countryCode || "+212"} ${
                    item.contact?.phone || ""
                  }`.trim();

                  return (
                    <tr
                      key={item._id}
                      className={`transition-colors ${
                        isDark ? "hover:bg-white/[0.02]" : "hover:bg-[#F5F2EC]/60"
                      }`}
                    >
                      <td className="py-4 px-5 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[9px] uppercase tracking-[0.2em] font-semibold ${
                            isListingItem
                              ? isDark
                                ? "border-[#B6A17E]/50 text-[#B6A17E] bg-[#B6A17E]/10"
                                : "border-[#927750]/50 text-[#927750] bg-[#927750]/10"
                              : isDark
                              ? "border-white/20 text-white/80 bg-white/5"
                              : "border-[#29251F]/25 text-[#29251F] bg-[#EDE8DF]"
                          }`}
                        >
                          {isListingItem ? (
                            <Home className="w-3 h-3" />
                          ) : (
                            <KeyRound className="w-3 h-3" />
                          )}
                          {isListingItem
                            ? t("leadsBadgeListing")
                            : t("leadsBadgeManagement")}
                        </span>
                        <p className={`text-[10px] mt-2 ${mutedClass}`}>
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleDateString(
                                dateLocale,
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : ""}
                        </p>
                      </td>

                      <td className="py-4 px-5 align-top">
                        <p className="font-serif text-base">
                          {item.contact?.firstName} {item.contact?.lastName}
                        </p>
                        <div className={`flex flex-col gap-1 mt-1.5 text-[11px] ${mutedClass}`}>
                          <a
                            href={`mailto:${item.contact?.email}`}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--brand-gold)]"
                          >
                            <Mail className="w-3 h-3" />
                            {item.contact?.email}
                          </a>
                          <a
                            href={`tel:${fullPhone.replace(/\s+/g, "")}`}
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 hover:text-[var(--brand-gold)] w-fit"
                          >
                            <Phone className="w-3 h-3" />
                            {fullPhone}
                          </a>
                        </div>
                      </td>

                      <td className="py-4 px-5 align-top space-y-1">
                        <p className="font-serif text-base">
                          {translateOption(item.accommodationType)}
                        </p>
                        {item.bedrooms && item.bedrooms !== "Non applicable" && (
                          <p className={mutedClass}>
                            {t("leadsBedroomsPrefix")}{" "}
                            <span className="font-medium">
                              {translateOption(item.bedrooms)}
                            </span>
                          </p>
                        )}
                        {isListingItem && (item.city || item.neighborhood) && (
                          <p className={`inline-flex items-center gap-1 ${mutedClass}`}>
                            <MapPin className="w-3 h-3" style={{ color: gold }} />
                            {[item.neighborhood, item.city]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-5 align-top space-y-1">
                        {isListingItem ? (
                          <>
                            <p
                              className="text-[10px] uppercase tracking-[0.2em] font-semibold"
                              style={{ color: gold }}
                            >
                              {translateOption(item.transactionType)}
                            </p>
                            {item.price ? (
                              <p className="font-medium">
                                {Number(item.price).toLocaleString()} {t("mad")}
                              </p>
                            ) : null}
                            {item.surface ? (
                              <p className={mutedClass}>{item.surface} m²</p>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <p
                              className="text-[10px] uppercase tracking-[0.2em] font-semibold"
                              style={{ color: gold }}
                            >
                              {translateOption(item.serviceType)}
                            </p>
                            <p className={mutedClass}>
                              {translateOption(item.availability)}
                            </p>
                            <p className={mutedClass}>
                              {t("leadsPlatformsPrefix")}{" "}
                              {translateOption(item.otherPlatforms)}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="py-4 px-5 align-top">
                        <select
                          aria-label={t("status")}
                          value={item.status}
                          disabled={updatingId === item._id}
                          onChange={(e) =>
                            handleStatusChange(item._id, e.target.value)
                          }
                          className={`text-[10px] uppercase tracking-[0.15em] font-semibold px-3 py-2 border outline-none cursor-pointer ${statusStyle(
                            item.status
                          )}`}
                        >
                          {STATUS_VALUES.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className={
                                isDark
                                  ? "bg-[#101010] text-white"
                                  : "bg-[#FCFAF6] text-[#29251F]"
                              }
                            >
                              {statusLabel(st)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className={`py-4 px-5 align-top ${isRTL ? "text-left" : "text-right"}`}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLead(item);
                              setNotesDraft(item.notes || "");
                            }}
                            title={t("view")}
                            className={`p-2.5 border transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id)}
                            title={t("delete")}
                            className="p-2.5 border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lead Details & Notes Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xl border p-8 space-y-6 shadow-2xl ${cardClass}`}>
            <div className={`flex items-start justify-between pb-5 border-b ${borderClass}`}>
              <div>
                <span
                  className="text-[9px] uppercase tracking-[0.35em] font-bold block mb-1"
                  style={{ color: gold }}
                >
                  {selectedLead.requestType === "property-listing"
                    ? t("wizardEyebrowListing")
                    : t("wizardEyebrowManagement")}
                </span>
                <h3 className="text-2xl font-serif">
                  {selectedLead.contact?.firstName}{" "}
                  {selectedLead.contact?.lastName}
                </h3>
                <p className={`text-xs mt-1 ${mutedClass}`}>
                  {selectedLead.contact?.email} ·{" "}
                  {selectedLead.contact?.countryCode}{" "}
                  {selectedLead.contact?.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className={`p-2 border ${borderClass} cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className={`p-4 border ${borderClass}`}>
                <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                  {t("propertyType")}
                </span>
                <span className="font-serif text-base mt-1 block">
                  {translateOption(selectedLead.accommodationType)}
                  {selectedLead.bedrooms &&
                  selectedLead.bedrooms !== "Non applicable"
                    ? ` (${translateOption(selectedLead.bedrooms)})`
                    : ""}
                </span>
              </div>

              {selectedLead.requestType === "property-listing" ? (
                <>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("leadsTransactionPrice")}
                    </span>
                    <span
                      className="font-serif text-base mt-1 block"
                      style={{ color: gold }}
                    >
                      {translateOption(selectedLead.transactionType)}
                      {selectedLead.price
                        ? ` · ${Number(selectedLead.price).toLocaleString()} ${t("mad")}`
                        : ""}
                    </span>
                  </div>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("leadsLocation")}
                    </span>
                    <span className="font-medium mt-1 block">
                      {[selectedLead.neighborhood, selectedLead.city]
                        .filter(Boolean)
                        .join(", ") || "Marrakech"}
                    </span>
                  </div>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("surface")}
                    </span>
                    <span className="font-medium mt-1 block">
                      {selectedLead.surface ? `${selectedLead.surface} m²` : "—"}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("leadsDesiredPlan")}
                    </span>
                    <span
                      className="font-serif text-base mt-1 block"
                      style={{ color: gold }}
                    >
                      {translateOption(selectedLead.serviceType)}
                    </span>
                  </div>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("wizardAvailabilityTitle")}
                    </span>
                    <span className="font-medium mt-1 block">
                      {translateOption(selectedLead.availability)}
                    </span>
                  </div>
                  <div className={`p-4 border ${borderClass}`}>
                    <span className={`text-[9px] uppercase tracking-widest block ${mutedClass}`}>
                      {t("wizardPlatformsTitle")}
                    </span>
                    <span className="font-medium mt-1 block">
                      {translateOption(selectedLead.otherPlatforms)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {selectedLead.description && (
              <div className={`p-4 border text-xs ${borderClass}`}>
                <span className={`text-[9px] uppercase tracking-widest block mb-1.5 ${mutedClass}`}>
                  {t("leadsClientDescription")}
                </span>
                <p className="leading-relaxed">{selectedLead.description}</p>
              </div>
            )}

            {selectedLead.amenities?.length > 0 && (
              <div className="text-xs">
                <span className={`text-[9px] uppercase tracking-widest block mb-2 ${mutedClass}`}>
                  {t("wizardAmenitiesTitle")}
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedLead.amenities.map((a) => (
                    <span
                      key={a}
                      className={`px-3 py-1 border text-[10px] uppercase tracking-wider ${borderClass}`}
                      style={{ color: gold }}
                    >
                      {translateOption(a)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className={`text-[10px] uppercase tracking-[0.25em] block ${mutedClass}`}>
                {t("leadsInternalNotes")}
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder={t("leadsNotesPlaceholder")}
                className={`w-full border p-3.5 text-xs outline-none focus:border-[var(--brand-gold)] ${
                  isDark
                    ? "bg-[#151515] border-white/10 text-white"
                    : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F]"
                }`}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className={`px-6 py-3 border text-[10px] uppercase tracking-[0.3em] font-medium cursor-pointer ${borderClass}`}
              >
                {t("close")}
              </button>
              <button
                type="button"
                disabled={savingNotes}
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-2 px-7 py-3 text-white text-[10px] uppercase tracking-[0.3em] font-bold disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: gold }}
              >
                <Save className="w-3.5 h-3.5" />
                {savingNotes ? t("adminsSaving") : t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
