"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Globe,
  Home,
  KeyRound,
  Landmark,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Trees,
  Waves,
  Wind,
  ArrowUpDown,
} from "lucide-react";

import {
  selectRequestType,
  nextStep,
  prevStep,
  setWizardField,
  toggleAmenity,
  setContactField,
  setWizardSubmitted,
  resetWizard,
} from "@/redux/slices/rentalWizardSlice";
import { submitRentalWizardAPI } from "@/services/rental.service";
import { translations } from "@/i18n/translations";
import { Header } from "@/components/home/Header";
import { Footer } from "@/components/home/Footer";

const COUNTRY_CODES = [
  { code: "+212", en: "Morocco (+212)", fr: "Maroc (+212)", ar: "المغرب (+212)" },
  { code: "+33", en: "France (+33)", fr: "France (+33)", ar: "فرنسا (+33)" },
  { code: "+34", en: "Spain (+34)", fr: "Espagne (+34)", ar: "إسبانيا (+34)" },
  { code: "+44", en: "UK (+44)", fr: "Royaume-Uni (+44)", ar: "المملكة المتحدة (+44)" },
  { code: "+32", en: "Belgium (+32)", fr: "Belgique (+32)", ar: "بلجيكا (+32)" },
  { code: "+41", en: "Switzerland (+41)", fr: "Suisse (+41)", ar: "سويسرا (+41)" },
  { code: "+49", en: "Germany (+49)", fr: "Allemagne (+49)", ar: "ألمانيا (+49)" },
  { code: "+39", en: "Italy (+39)", fr: "Italie (+39)", ar: "إيطاليا (+39)" },
  { code: "+971", en: "UAE (+971)", fr: "EAU (+971)", ar: "الإمارات (+971)" },
  { code: "+1", en: "USA / Canada (+1)", fr: "USA / Canada (+1)", ar: "أمريكا / كندا (+1)" },
];

export default function RentalWizard() {
  const dispatch = useDispatch();
  const { requestType, step, submitted, formData } = useSelector(
    (state) => state.rentalWizard
  );
  const mode = useSelector((state) => state.theme?.mode) || "light";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const gold = isDark ? "#B6A17E" : "#927750";
  const isListing = requestType === "property-listing";
  const isManagement = requestType === "property-management";
  const totalSteps = isListing ? 6 : 7;
  const isContactStep = step === totalSteps;
  const progressPercent = submitted
    ? 100
    : step === 0
    ? 0
    : Math.round((step / totalSteps) * 100);

  // Canonical DB values paired with translated display labels
  const transactionOptions = [
    { value: "Vente", label: t("wizardTxSale"), desc: t("wizardTxSaleDesc") },
    {
      value: "Location longue durée",
      label: t("wizardTxLongRent"),
      desc: t("wizardTxLongRentDesc"),
    },
    {
      value: "Location saisonnière",
      label: t("wizardTxSeasonalRent"),
      desc: t("wizardTxSeasonalRentDesc"),
    },
  ];

  const listingPropertyTypes = [
    { value: "Villa", label: t("wizardTypeVilla"), icon: Home },
    { value: "Riad", label: t("wizardTypeRiad"), icon: Sparkles },
    { value: "Appartement", label: t("wizardTypeApartment"), icon: Building2 },
    { value: "Maison", label: t("wizardTypeHouse"), icon: Landmark },
    { value: "Studio", label: t("wizardTypeStudio"), icon: KeyRound },
    { value: "Terrain", label: t("wizardTypeLand"), icon: MapPin },
  ];

  const managementPropertyTypes = [
    { value: "Studio", label: t("wizardTypeStudio"), icon: KeyRound },
    { value: "Appartement", label: t("wizardTypeApartment"), icon: Building2 },
    { value: "Villa", label: t("wizardTypeVilla"), icon: Home },
    { value: "Riad", label: t("wizardTypeRiad"), icon: Sparkles },
    { value: "Autre", label: t("wizardTypeOther"), icon: Plus },
  ];

  const bedroomOptions = [
    { value: "1", label: "1" },
    { value: "2", label: "2" },
    { value: "3", label: "3" },
    { value: "4", label: "4" },
    { value: "5", label: "5" },
    { value: "Plus que 5", label: t("wizardBedroomsMore5") },
  ];

  const availabilityOptions = [
    {
      value: "Quelques semaines",
      label: t("wizardAvailWeeks"),
      desc: t("wizardAvailWeeksDesc"),
    },
    {
      value: "Quelques mois",
      label: t("wizardAvailMonths"),
      desc: t("wizardAvailMonthsDesc"),
    },
    {
      value: "Presque toute l'année",
      label: t("wizardAvailYear"),
      desc: t("wizardAvailYearDesc"),
    },
  ];

  const managementAmenities = [
    { value: "Piscine", label: t("wizardAmenityPool"), icon: Waves },
    { value: "Jacuzzi", label: t("wizardAmenityJacuzzi"), icon: Sparkles },
    { value: "Parking", label: t("wizardAmenityParking"), icon: Car },
    { value: "Climatisation", label: t("wizardAmenityAC"), icon: Wind },
    { value: "Ascenseur", label: t("wizardAmenityElevator"), icon: ArrowUpDown },
    { value: "Autres", label: t("wizardAmenityOther"), icon: Plus },
  ];

  const listingAmenities = [
    { value: "Piscine", label: t("wizardAmenityPool"), icon: Waves },
    { value: "Jardin", label: t("wizardAmenityGarden"), icon: Trees },
    { value: "Parking", label: t("wizardAmenityParking"), icon: Car },
    { value: "Climatisation", label: t("wizardAmenityAC"), icon: Wind },
    { value: "Sécurité 24/7", label: t("wizardAmenitySecurity"), icon: ShieldCheck },
    { value: "Terrasse / Rooftop", label: t("wizardAmenityRooftop"), icon: Sparkles },
    { value: "Meublé", label: t("wizardAmenityFurnished"), icon: Home },
    { value: "Ascenseur", label: t("wizardAmenityElevator"), icon: ArrowUpDown },
  ];

  const platformOptions = [
    { value: "Oui", label: t("yes"), desc: t("wizardPlatformsYesDesc") },
    { value: "Non", label: t("no"), desc: t("wizardPlatformsNoDesc") },
  ];

  const serviceOptions = [
    {
      value: "Intégrale",
      label: t("wizardServiceFull"),
      desc: t("wizardServiceFullDesc"),
    },
    {
      value: "Partielle",
      label: t("wizardServicePartial"),
      desc: t("wizardServicePartialDesc"),
    },
  ];

  const translateValue = (value) => {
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
      Intégrale: t("wizardServiceFull"),
      Partielle: t("wizardServicePartial"),
    };
    return map[value] || value;
  };

  const theme = {
    page: isDark ? "bg-[#080808] text-white" : "bg-[#F5F2EC] text-[#29251F]",
    card: isDark
      ? "bg-[#101010] border-white/10"
      : "bg-[#FCFAF6] border-[#E5DED2]",
    heading: isDark ? "text-white" : "text-[#29251F]",
    muted: isDark ? "text-white/50" : "text-[#746E64]",
    border: isDark ? "border-white/10" : "border-[#DED6C9]",
    input: isDark
      ? "bg-[#151515] border-white/10 text-white placeholder:text-white/25"
      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F] placeholder:text-[#A39A8D]",
  };

  const optionCardClass = (selected) =>
    `group w-full ${isRTL ? "text-right" : "text-left"} p-6 border transition-all duration-300 cursor-pointer flex items-center justify-between gap-4 ${
      selected
        ? isDark
          ? "border-[#B6A17E] bg-[#B6A17E]/12"
          : "border-[#927750] bg-[#927750]/10"
        : isDark
        ? "border-white/10 bg-[#151515]/70 hover:border-[#B6A17E]/60"
        : "border-[#DED6C9] bg-[#F5F2EC]/60 hover:border-[#927750]/70"
    }`;

  const inputClass = `w-full h-14 px-4 border rounded-none text-xs tracking-widest outline-none transition-all duration-300 focus:border-[var(--brand-gold)] ${theme.input}`;
  const labelClass = `block text-[10px] uppercase tracking-[0.25em] font-medium mb-2.5 ${theme.muted}`;

  const canAdvance = () => {
    if (step === 0) return Boolean(requestType);

    if (isListing) {
      switch (step) {
        case 1:
          return Boolean(formData.transactionType);
        case 2:
          return Boolean(formData.accommodationType);
        case 3:
          return Boolean(formData.city.trim());
        case 4:
          return (
            formData.accommodationType === "Terrain" ||
            Boolean(formData.bedrooms)
          );
        case 5:
          return Boolean(String(formData.price || "").trim());
        case 6:
          return Boolean(
            formData.contact.firstName.trim() &&
              formData.contact.lastName.trim() &&
              formData.contact.email.trim() &&
              formData.contact.phone.trim()
          );
        default:
          return false;
      }
    }

    switch (step) {
      case 1:
        return Boolean(formData.accommodationType);
      case 2:
        return Boolean(formData.bedrooms);
      case 3:
        return Boolean(formData.availability);
      case 4:
        return true;
      case 5:
        return Boolean(formData.otherPlatforms);
      case 6:
        return Boolean(formData.serviceType);
      case 7:
        return Boolean(
          formData.contact.firstName.trim() &&
            formData.contact.lastName.trim() &&
            formData.contact.email.trim() &&
            formData.contact.phone.trim()
        );
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (!canAdvance()) {
      toast.warning(t("wizardToastCompleteStep"));
      return;
    }
    dispatch(nextStep());
  };

  const handleBack = () => {
    dispatch(prevStep());
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    if (!canAdvance()) {
      toast.error(t("wizardToastContactRequired"));
      return;
    }

    setIsSubmitting(true);
    try {
      await submitRentalWizardAPI({
        requestType,
        ...formData,
        bedrooms:
          isListing && formData.accommodationType === "Terrain"
            ? "Non applicable"
            : formData.bedrooms,
      });
      toast.success(t("wizardToastSuccess"));
      dispatch(setWizardSubmitted(true));
    } catch (err) {
      toast.error(err?.response?.data?.message || t("wizardToastError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      lang={language}
      className={`min-h-screen flex flex-col transition-colors duration-300 selection:bg-[var(--brand-gold)] selection:text-white ${theme.page}`}
      style={{ "--brand-gold": gold }}
    >
      <Header />

      {/* Top Architectural Progress Bar */}
      <div
        className={`fixed top-20 left-0 right-0 z-40 h-[2px] ${
          isDark ? "bg-white/10" : "bg-[#DED6C9]"
        }`}
      >
        <motion.div
          className="h-full"
          style={{ backgroundColor: gold }}
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* Page Top Header */}
      <section className={`pt-36 pb-14 border-b ${theme.border}`}>
        <div className="max-w-4xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-4">
              <span
                className="text-[10px] tracking-[0.5em] uppercase font-medium block"
                style={{ color: gold }}
              >
                {step === 0
                  ? t("wizardEyebrowHome")
                  : isListing
                  ? t("wizardEyebrowListing")
                  : t("wizardEyebrowManagement")}
              </span>
              <h1 className={`text-4xl md:text-5xl font-serif ${theme.heading}`}>
                {step === 0
                  ? t("wizardTitleHome")
                  : isListing
                  ? t("wizardTitleListing")
                  : t("wizardTitleManagement")}
              </h1>
              <div className="w-16 h-[1px]" style={{ backgroundColor: gold }} />
            </div>

            {!submitted && step > 0 && (
              <div className={`${isRTL ? "md:text-left" : "md:text-right"} space-y-1`}>
                <p
                  className="text-[10px] tracking-[0.35em] uppercase font-semibold"
                  style={{ color: gold }}
                >
                  {t("wizardStepOf")} {step} / {totalSteps}
                </p>
                <p className={`text-[10px] tracking-[0.25em] uppercase ${theme.muted}`}>
                  {progressPercent}% {t("wizardCompleted")}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Wizard Card */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 lg:px-8 py-16">
        <div className={`border p-8 md:p-14 transition-colors duration-300 ${theme.card}`}>
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="submitted"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center py-8 space-y-8"
              >
                <div
                  className="w-16 h-16 mx-auto border flex items-center justify-center"
                  style={{ borderColor: gold }}
                >
                  <CheckCircle2 className="w-7 h-7" style={{ color: gold }} />
                </div>

                <div className="space-y-3">
                  <span
                    className="text-[10px] tracking-[0.4em] uppercase font-medium"
                    style={{ color: gold }}
                  >
                    {t("wizardConfirmedTag")}
                  </span>
                  <h2 className={`text-3xl md:text-4xl font-serif ${theme.heading}`}>
                    {t("wizardThankYou")}, {formData.contact.firstName}
                  </h2>
                  <p className={`text-sm font-light max-w-lg mx-auto leading-relaxed ${theme.muted}`}>
                    {isListing
                      ? t("wizardSuccessListing")
                      : t("wizardSuccessManagement")}
                  </p>
                </div>

                <div
                  className={`max-w-md mx-auto border p-6 text-xs space-y-3 ${theme.border}`}
                >
                  <div className="flex justify-between">
                    <span className={`uppercase tracking-widest text-[10px] ${theme.muted}`}>
                      {t("wizardSummaryService")}
                    </span>
                    <span className="font-medium" style={{ color: gold }}>
                      {isListing
                        ? t("wizardServiceListing")
                        : t("wizardServiceManagement")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={`uppercase tracking-widest text-[10px] ${theme.muted}`}>
                      {t("wizardSummaryProperty")}
                    </span>
                    <span className="font-medium">
                      {translateValue(formData.accommodationType)}
                      {formData.bedrooms && formData.bedrooms !== "Non applicable"
                        ? ` · ${translateValue(formData.bedrooms)}`
                        : ""}
                    </span>
                  </div>
                  {isListing ? (
                    <div className="flex justify-between">
                      <span className={`uppercase tracking-widest text-[10px] ${theme.muted}`}>
                        {t("wizardSummaryTransaction")}
                      </span>
                      <span className="font-medium">
                        {translateValue(formData.transactionType)}
                        {formData.price
                          ? ` · ${Number(formData.price).toLocaleString()} ${t("mad")}`
                          : ""}
                      </span>
                    </div>
                  ) : (
                    <div className="flex justify-between">
                      <span className={`uppercase tracking-widest text-[10px] ${theme.muted}`}>
                        {t("wizardSummaryPlan")}
                      </span>
                      <span className="font-medium">
                        {translateValue(formData.serviceType)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-5 pt-4">
                  <button
                    type="button"
                    onClick={() => dispatch(resetWizard())}
                    className="w-full sm:w-auto px-10 py-4 text-white text-[10px] tracking-[0.4em] uppercase font-bold transition-all hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: gold }}
                  >
                    {t("wizardNewRequest")}
                  </button>
                  <Link
                    href="/"
                    className={`w-full sm:w-auto px-10 py-4 border text-[10px] tracking-[0.4em] uppercase font-medium transition-all text-center ${theme.border} ${theme.heading}`}
                  >
                    {t("wizardBackHome")}
                  </Link>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`${requestType || "welcome"}-${step}`}
                initial={{ opacity: 0, x: isRTL ? -18 : 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isRTL ? 18 : -18 }}
                transition={{ duration: 0.25 }}
              >
                {/* ================= STEP 0: CHOOSE TRACK ================= */}
                {step === 0 && (
                  <div className="space-y-10">
                    <div className="space-y-3">
                      <p
                        className="text-[10px] tracking-[0.4em] uppercase font-medium"
                        style={{ color: gold }}
                      >
                        {t("wizardChooseEyebrow")}
                      </p>
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardChooseTitle")}
                      </h2>
                      <p className={`text-sm font-light leading-relaxed ${theme.muted}`}>
                        {t("wizardChooseSubtitle")}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Track A: Post Property */}
                      <button
                        type="button"
                        onClick={() =>
                          dispatch(selectRequestType("property-listing"))
                        }
                        className={`group ${isRTL ? "text-right" : "text-left"} p-8 border transition-all duration-500 flex flex-col justify-between gap-8 cursor-pointer ${
                          isDark
                            ? "border-white/10 bg-[#151515]/70 hover:border-[#B6A17E]"
                            : "border-[#DED6C9] bg-[#F5F2EC]/60 hover:border-[#927750]"
                        }`}
                      >
                        <div className="space-y-5">
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[10px] tracking-[0.35em] uppercase font-bold"
                              style={{ color: gold }}
                            >
                              {t("wizardTrackListingTag")}
                            </span>
                            <Home className="w-5 h-5" style={{ color: gold }} />
                          </div>
                          <h3 className={`text-2xl font-serif ${theme.heading}`}>
                            {t("wizardTrackListingTitle")}
                          </h3>
                          <p className={`text-xs leading-relaxed font-light ${theme.muted}`}>
                            {t("wizardTrackListingDesc")}
                          </p>
                        </div>

                        <div
                          className="inline-flex items-center gap-3 text-[10px] tracking-[0.35em] uppercase font-bold"
                          style={{ color: gold }}
                        >
                          {t("wizardStart")}
                          <ArrowRight
                            className={`w-4 h-4 transition-transform ${
                              isRTL
                                ? "rotate-180 group-hover:-translate-x-1.5"
                                : "group-hover:translate-x-1.5"
                            }`}
                          />
                        </div>
                      </button>

                      {/* Track B: Property Management */}
                      <button
                        type="button"
                        onClick={() =>
                          dispatch(selectRequestType("property-management"))
                        }
                        className={`group ${isRTL ? "text-right" : "text-left"} p-8 border transition-all duration-500 flex flex-col justify-between gap-8 cursor-pointer ${
                          isDark
                            ? "border-white/10 bg-[#151515]/70 hover:border-[#B6A17E]"
                            : "border-[#DED6C9] bg-[#F5F2EC]/60 hover:border-[#927750]"
                        }`}
                      >
                        <div className="space-y-5">
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[10px] tracking-[0.35em] uppercase font-bold"
                              style={{ color: gold }}
                            >
                              {t("wizardTrackManagementTag")}
                            </span>
                            <KeyRound className="w-5 h-5" style={{ color: gold }} />
                          </div>
                          <h3 className={`text-2xl font-serif ${theme.heading}`}>
                            {t("wizardTrackManagementTitle")}
                          </h3>
                          <p className={`text-xs leading-relaxed font-light ${theme.muted}`}>
                            {t("wizardTrackManagementDesc")}
                          </p>
                        </div>

                        <div
                          className="inline-flex items-center gap-3 text-[10px] tracking-[0.35em] uppercase font-bold"
                          style={{ color: gold }}
                        >
                          {t("wizardStart")}
                          <ArrowRight
                            className={`w-4 h-4 transition-transform ${
                              isRTL
                                ? "rotate-180 group-hover:-translate-x-1.5"
                                : "group-hover:translate-x-1.5"
                            }`}
                          />
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* ================= TRACK A: PROPERTY LISTING ================= */}
                {isListing && step === 1 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardTransactionTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardTransactionSubtitle")}
                      </p>
                    </div>
                    <div className="space-y-4">
                      {transactionOptions.map((opt) => {
                        const selected = formData.transactionType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "transactionType",
                                  value: opt.value,
                                })
                              )
                            }
                            className={optionCardClass(selected)}
                          >
                            <div>
                              <p className={`font-serif text-xl ${theme.heading}`}>
                                {opt.label}
                              </p>
                              <p className={`text-xs font-light mt-1 ${theme.muted}`}>
                                {opt.desc}
                              </p>
                            </div>
                            {selected && (
                              <span
                                className="w-7 h-7 flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: gold }}
                              >
                                <Check className="w-4 h-4" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isListing && step === 2 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardPropertyTypeTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardPropertyTypeSubtitle")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {listingPropertyTypes.map((opt) => {
                        const Icon = opt.icon;
                        const selected =
                          formData.accommodationType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "accommodationType",
                                  value: opt.value,
                                })
                              )
                            }
                            className={optionCardClass(selected)}
                          >
                            <div className="flex items-center gap-4">
                              <Icon className="w-5 h-5" style={{ color: gold }} />
                              <span className={`font-serif text-lg ${theme.heading}`}>
                                {opt.label}
                              </span>
                            </div>
                            {selected && (
                              <span
                                className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: gold }}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isListing && step === 3 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardLocationTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardLocationSubtitle")}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className={labelClass}>{t("wizardCityLabel")}</label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) =>
                            dispatch(
                              setWizardField({
                                field: "city",
                                value: e.target.value,
                              })
                            )
                          }
                          placeholder="Marrakech"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {t("wizardNeighborhoodLabel")}
                        </label>
                        <input
                          type="text"
                          value={formData.neighborhood}
                          onChange={(e) =>
                            dispatch(
                              setWizardField({
                                field: "neighborhood",
                                value: e.target.value,
                              })
                            )
                          }
                          placeholder={t("wizardNeighborhoodPlaceholder")}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>{t("wizardSurfaceLabel")}</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.surface}
                        onChange={(e) =>
                          dispatch(
                            setWizardField({
                              field: "surface",
                              value: e.target.value,
                            })
                          )
                        }
                        placeholder={t("wizardSurfacePlaceholder")}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                {isListing && step === 4 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardSpecsTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardSpecsSubtitle")}
                      </p>
                    </div>

                    {formData.accommodationType !== "Terrain" && (
                      <div className="space-y-4">
                        <label className={labelClass}>
                          {t("wizardBedroomsLabel")}
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                          {bedroomOptions.map((opt) => {
                            const selected = formData.bedrooms === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  dispatch(
                                    setWizardField({
                                      field: "bedrooms",
                                      value: opt.value,
                                    })
                                  )
                                }
                                className={`py-4 px-2 border text-center text-xs font-medium tracking-wider transition-all cursor-pointer ${
                                  selected
                                    ? "text-white"
                                    : isDark
                                    ? "border-white/10 bg-[#151515] hover:border-[#B6A17E]/60"
                                    : "border-[#DED6C9] bg-[#F5F2EC] hover:border-[#927750]"
                                }`}
                                style={
                                  selected
                                    ? { backgroundColor: gold, borderColor: gold }
                                    : undefined
                                }
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      <label className={labelClass}>
                        {t("wizardAmenitiesLabel")}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {listingAmenities.map((opt) => {
                          const Icon = opt.icon;
                          const selected = formData.amenities.includes(
                            opt.value
                          );
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => dispatch(toggleAmenity(opt.value))}
                              className={optionCardClass(selected)}
                            >
                              <div className="flex items-center gap-3.5">
                                <Icon className="w-4 h-4" style={{ color: gold }} />
                                <span className={`text-sm font-medium ${theme.heading}`}>
                                  {opt.label}
                                </span>
                              </div>
                              <span
                                className={`w-5 h-5 border flex items-center justify-center shrink-0 ${
                                  selected ? "text-white" : theme.border
                                }`}
                                style={
                                  selected
                                    ? { backgroundColor: gold, borderColor: gold }
                                    : undefined
                                }
                              >
                                {selected && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {isListing && step === 5 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardPriceTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardPriceSubtitle")}
                      </p>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <label className={labelClass}>
                          {t("wizardPriceInputLabel")}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.price}
                          onChange={(e) =>
                            dispatch(
                              setWizardField({
                                field: "price",
                                value: e.target.value,
                              })
                            )
                          }
                          placeholder={t("wizardPricePlaceholder")}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          {t("wizardPropertyTitleLabel")}
                        </label>
                        <input
                          type="text"
                          value={formData.propertyTitle}
                          onChange={(e) =>
                            dispatch(
                              setWizardField({
                                field: "propertyTitle",
                                value: e.target.value,
                              })
                            )
                          }
                          placeholder={t("wizardPropertyTitlePlaceholder")}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          {t("wizardDescriptionLabel")}
                        </label>
                        <textarea
                          rows={4}
                          value={formData.description}
                          onChange={(e) =>
                            dispatch(
                              setWizardField({
                                field: "description",
                                value: e.target.value,
                              })
                            )
                          }
                          placeholder={t("wizardDescriptionPlaceholder")}
                          className={`w-full p-4 border rounded-none text-xs tracking-wider outline-none resize-none transition-all duration-300 focus:border-[var(--brand-gold)] ${theme.input}`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* ================= TRACK B: PROPERTY MANAGEMENT ================= */}
                {isManagement && step === 1 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardAccommodationTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardAccommodationSubtitle")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {managementPropertyTypes.map((opt) => {
                        const Icon = opt.icon;
                        const selected =
                          formData.accommodationType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "accommodationType",
                                  value: opt.value,
                                })
                              )
                            }
                            className={optionCardClass(selected)}
                          >
                            <div className="flex items-center gap-4">
                              <Icon className="w-5 h-5" style={{ color: gold }} />
                              <span className={`font-serif text-lg ${theme.heading}`}>
                                {opt.label}
                              </span>
                            </div>
                            {selected && (
                              <span
                                className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: gold }}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isManagement && step === 2 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardBedroomsTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardBedroomsSubtitle")}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {bedroomOptions.map((opt) => {
                        const selected = formData.bedrooms === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "bedrooms",
                                  value: opt.value,
                                })
                              )
                            }
                            className={`p-6 border transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-3 ${
                              selected
                                ? isDark
                                  ? "border-[#B6A17E] bg-[#B6A17E]/15"
                                  : "border-[#927750] bg-[#927750]/12"
                                : isDark
                                ? "border-white/10 bg-[#151515]/70 hover:border-[#B6A17E]/60"
                                : "border-[#DED6C9] bg-[#F5F2EC]/60 hover:border-[#927750]"
                            }`}
                          >
                            <BedDouble className="w-5 h-5" style={{ color: gold }} />
                            <span className={`font-serif text-xl ${theme.heading}`}>
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isManagement && step === 3 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardAvailabilityTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardAvailabilitySubtitle")}
                      </p>
                    </div>
                    <div className="space-y-4">
                      {availabilityOptions.map((opt) => {
                        const selected = formData.availability === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "availability",
                                  value: opt.value,
                                })
                              )
                            }
                            className={optionCardClass(selected)}
                          >
                            <div className="flex items-start gap-4">
                              <Calendar
                                className="w-5 h-5 mt-1 shrink-0"
                                style={{ color: gold }}
                              />
                              <div>
                                <p className={`font-serif text-xl ${theme.heading}`}>
                                  {opt.label}
                                </p>
                                <p className={`text-xs font-light mt-1 ${theme.muted}`}>
                                  {opt.desc}
                                </p>
                              </div>
                            </div>
                            {selected && (
                              <span
                                className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: gold }}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isManagement && step === 4 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardAmenitiesTitle")}
                      </h2>
                      <p
                        className="text-[10px] tracking-[0.3em] uppercase font-semibold"
                        style={{ color: gold }}
                      >
                        {t("wizardAmenitiesMultiNote")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {managementAmenities.map((opt) => {
                        const Icon = opt.icon;
                        const selected = formData.amenities.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => dispatch(toggleAmenity(opt.value))}
                            className={optionCardClass(selected)}
                          >
                            <div className="flex items-center gap-4">
                              <Icon className="w-5 h-5" style={{ color: gold }} />
                              <span className={`font-serif text-lg ${theme.heading}`}>
                                {opt.label}
                              </span>
                            </div>
                            <span
                              className={`w-5 h-5 border flex items-center justify-center shrink-0 ${
                                selected ? "text-white" : theme.border
                              }`}
                              style={
                                selected
                                  ? { backgroundColor: gold, borderColor: gold }
                                  : undefined
                              }
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isManagement && step === 5 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardPlatformsTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardPlatformsSubtitle")}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      {platformOptions.map((opt) => {
                        const selected = formData.otherPlatforms === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "otherPlatforms",
                                  value: opt.value,
                                })
                              )
                            }
                            className={`p-7 border ${isRTL ? "text-right" : "text-left"} transition-all duration-300 cursor-pointer space-y-4 ${
                              selected
                                ? isDark
                                  ? "border-[#B6A17E] bg-[#B6A17E]/12"
                                  : "border-[#927750] bg-[#927750]/10"
                                : isDark
                                ? "border-white/10 bg-[#151515]/70 hover:border-[#B6A17E]/60"
                                : "border-[#DED6C9] bg-[#F5F2EC]/60 hover:border-[#927750]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <Globe className="w-5 h-5" style={{ color: gold }} />
                              {selected && (
                                <span
                                  className="w-6 h-6 flex items-center justify-center text-white"
                                  style={{ backgroundColor: gold }}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                            <div>
                              <p className={`font-serif text-2xl ${theme.heading}`}>
                                {opt.label}
                              </p>
                              <p className={`text-xs font-light mt-1.5 ${theme.muted}`}>
                                {opt.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isManagement && step === 6 && (
                  <div className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardServiceTypeTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardServiceTypeSubtitle")}
                      </p>
                    </div>
                    <div className="space-y-4">
                      {serviceOptions.map((opt) => {
                        const selected = formData.serviceType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              dispatch(
                                setWizardField({
                                  field: "serviceType",
                                  value: opt.value,
                                })
                              )
                            }
                            className={optionCardClass(selected)}
                          >
                            <div>
                              <p className={`font-serif text-xl ${theme.heading}`}>
                                {opt.label}
                              </p>
                              <p className={`text-xs font-light mt-1.5 leading-relaxed ${theme.muted}`}>
                                {opt.desc}
                              </p>
                            </div>
                            {selected && (
                              <span
                                className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: gold }}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ================= FINAL CONTACT STEP ================= */}
                {step > 0 && isContactStep && (
                  <form onSubmit={handleFinalSubmit} className="space-y-8">
                    <div className="space-y-2">
                      <h2 className={`text-2xl md:text-3xl font-serif ${theme.heading}`}>
                        {t("wizardContactTitle")}
                      </h2>
                      <p className={`text-xs tracking-wider font-light ${theme.muted}`}>
                        {t("wizardContactSubtitle")}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className={labelClass}>
                          {t("wizardFirstNameLabel")}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={t("wizardFirstNamePlaceholder")}
                          value={formData.contact.firstName}
                          onChange={(e) =>
                            dispatch(
                              setContactField({
                                field: "firstName",
                                value: e.target.value,
                              })
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          {t("wizardLastNameLabel")}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={t("wizardLastNamePlaceholder")}
                          value={formData.contact.lastName}
                          onChange={(e) =>
                            dispatch(
                              setContactField({
                                field: "lastName",
                                value: e.target.value,
                              })
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>{t("wizardEmailLabel")}</label>
                      <input
                        type="email"
                        required
                        placeholder={t("wizardEmailPlaceholder")}
                        value={formData.contact.email}
                        onChange={(e) =>
                          dispatch(
                            setContactField({
                              field: "email",
                              value: e.target.value,
                            })
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>{t("wizardPhoneLabel")}</label>
                      <div className="flex gap-3" dir="ltr">
                        <select
                          aria-label="Country code"
                          value={formData.contact.countryCode}
                          onChange={(e) =>
                            dispatch(
                              setContactField({
                                field: "countryCode",
                                value: e.target.value,
                              })
                            )
                          }
                          className={`h-14 px-3 border rounded-none text-xs tracking-wider outline-none shrink-0 ${theme.input}`}
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c[language] || c.en}
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          required
                          placeholder="6 00 00 00 00"
                          value={formData.contact.phone}
                          onChange={(e) =>
                            dispatch(
                              setContactField({
                                field: "phone",
                                value: e.target.value,
                              })
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* Footer Buttons */}
                    <div
                      className={`flex items-center justify-between pt-8 border-t ${theme.border}`}
                    >
                      <button
                        type="button"
                        onClick={handleBack}
                        className={`inline-flex items-center gap-3 px-6 py-4 border text-[10px] tracking-[0.35em] uppercase font-medium transition-colors cursor-pointer ${theme.border} ${theme.muted} hover:text-[var(--brand-gold)]`}
                      >
                        <ArrowLeft
                          className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                        />
                        {t("wizardBack")}
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-3 px-10 py-4 text-white text-[10px] tracking-[0.4em] uppercase font-bold transition-all duration-300 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        style={{ backgroundColor: gold }}
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t("wizardSubmitting")}
                          </>
                        ) : (
                          <>
                            {t("wizardSubmit")}
                            <ArrowRight
                              className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                            />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {/* Navigation Footer for Intermediate Steps */}
                {step > 0 && !isContactStep && (
                  <div
                    className={`flex items-center justify-between mt-12 pt-8 border-t ${theme.border}`}
                  >
                    <button
                      type="button"
                      onClick={handleBack}
                      className={`inline-flex items-center gap-3 px-6 py-4 border text-[10px] tracking-[0.35em] uppercase font-medium transition-colors cursor-pointer ${theme.border} ${theme.muted} hover:text-[var(--brand-gold)]`}
                    >
                      <ArrowLeft
                        className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                      />
                      {t("wizardBack")}
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      disabled={!canAdvance()}
                      className="inline-flex items-center gap-3 px-10 py-4 text-white text-[10px] tracking-[0.4em] uppercase font-bold transition-all duration-300 hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      style={{ backgroundColor: gold }}
                    >
                      {t("wizardNext")}
                      <ArrowRight
                        className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
}
