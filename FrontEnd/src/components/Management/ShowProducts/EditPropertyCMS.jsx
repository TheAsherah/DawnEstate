"use client";

import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FiArrowLeft, FiSave } from "react-icons/fi";
import { getPropertyByIdAPI, updatePropertyAPI } from "@/services/user.service";
import { translations } from "@/i18n/translations";
import { AVAILABILITY_STATUSES, STATUS_LABEL_KEYS } from "@/utils/propertyStatus";

export default function EditPropertyCMS({ propertyId, onBack }) {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    price: "",
    category: "villa",
    prestation: "sale",
    city: "Marrakech",
    address: "",
    surface: "",
    bedrooms: "",
    bathrooms: "",
    pool: "yes",
    availabilityStatus: "available",
    metaTitle: "",
    metaDescription: "",
    description: "",
  });

  useEffect(() => {
    let active = true;
    async function loadProperty() {
      setLoading(true);
      try {
        const res = await getPropertyByIdAPI(propertyId);
        const p = res?.data;
        if (active && p) {
          setForm({
            title: p.title || "",
            slug: p.slug || "",
            price: p.price ?? "",
            pricingMode:
              p.pricingMode || (p.price == null ? "on_request" : "fixed"),
            category: p.category || "villa",
            prestation: p.prestation || "sale",
            city: p.city || "Marrakech",
            address: p.address || "",
            surface: p.surface ?? "",
            bedrooms: p.bedrooms ?? "",
            bathrooms: p.bathrooms ?? "",
            pool: p.pool || "yes",
            availabilityStatus: p.availabilityStatus || "available",
            metaTitle: p.metaTitle || "",
            metaDescription: p.metaDescription || "",
            description: p.description || "",
          });
        }
      } catch (err) {
        toast.error("Failed to load property details");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (propertyId) loadProperty();
    return () => {
      active = false;
    };
  }, [propertyId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Title is required.");
      return;
    }

    const cleanedPrice = String(form.price ?? "").replace(/,/g, "").trim();
    if (
      form.pricingMode !== "on_request" &&
      cleanedPrice !== "" &&
      (Number.isNaN(Number(cleanedPrice)) || Number(cleanedPrice) < 0)
    ) {
      toast.error("Please enter a valid numeric price or leave it empty.");
      return;
    }

    const effectivePricingMode =
      form.pricingMode === "fixed" && cleanedPrice === ""
        ? "on_request"
        : form.pricingMode;

    setSaving(true);
    try {
      await updatePropertyAPI(propertyId, {
        ...form,
        pricingMode: effectivePricingMode,
        price: effectivePricingMode === "on_request" ? "" : cleanedPrice,
      });
      toast.success("Property updated successfully!");
      if (onBack) onBack();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update property");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = `w-full border rounded-xl p-3.5 text-sm outline-none transition-all ${
    isDark
      ? "bg-zinc-900/70 border-white/10 text-white focus:border-warm-brown"
      : "bg-white border-slate-200 text-slate-900 focus:border-warm-brown"
  }`;

  if (loading) {
    return (
      <div className="py-20 text-center text-xs uppercase tracking-widest text-zinc-500">
        Loading property...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs uppercase tracking-wider font-semibold transition-all ${
            isDark
              ? "border-white/10 text-zinc-300 hover:bg-zinc-900"
              : "border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <FiArrowLeft /> Back to Properties
        </button>

        <h2 className="text-xl font-serif font-bold tracking-wider">
          Edit Property
        </h2>
      </div>

      <form
        onSubmit={handleSave}
        className={`p-8 rounded-2xl border space-y-6 ${
          isDark
            ? "bg-zinc-950/70 border-white/10 text-white"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Title
            </label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Slug
            </label>
            <input
              name="slug"
              value={form.slug}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Pricing Mode
            </label>
            <select
              name="pricingMode"
              value={form.pricingMode || "fixed"}
              onChange={(e) => {
                const nextMode = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  pricingMode: nextMode,
                  price: nextMode === "on_request" ? "" : prev.price,
                }));
              }}
              className={inputClass}
            >
              <option value="fixed">Fixed Price</option>
              <option value="on_request">No Price (Price on Request)</option>
              <option value="calendar">Dynamic Calendar Pricing</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Price (MAD) — Optional
            </label>
            <input
              name="price"
              type="number"
              min="0"
              disabled={form.pricingMode === "on_request"}
              placeholder={
                form.pricingMode === "on_request"
                  ? "Price on Request"
                  : "Leave empty for Price on Request"
              }
              value={form.pricingMode === "on_request" ? "" : form.price}
              onChange={handleChange}
              className={`${inputClass} disabled:opacity-50`}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Category
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="villa">Villa</option>
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="studio">Studio</option>
              <option value="land">Land</option>
              <option value="daily-renting">Daily Renting</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Listing Type
            </label>
            <select
              name="prestation"
              value={form.prestation}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="sale">Sale</option>
              <option value="rent">Rent / Airbnb</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              City
            </label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Address
            </label>
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Surface (m²)
            </label>
            <input
              name="surface"
              type="number"
              value={form.surface}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Bedrooms
            </label>
            <input
              name="bedrooms"
              type="number"
              value={form.bedrooms}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Bathrooms
            </label>
            <input
              name="bathrooms"
              type="number"
              value={form.bathrooms}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Pool
            </label>
            <select
              name="pool"
              value={form.pool}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
            {t("availabilityStatusLabel")}
          </label>
          <select
            name="availabilityStatus"
            value={form.availabilityStatus}
            onChange={handleChange}
            className={inputClass}
          >
            {AVAILABILITY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABEL_KEYS[s])}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
            Description (HTML or Text)
          </label>
          <textarea
            name="description"
            rows={6}
            value={form.description}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Meta Title
            </label>
            <input
              name="metaTitle"
              value={form.metaTitle}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-zinc-400 mb-2">
              Meta Description
            </label>
            <input
              name="metaDescription"
              value={form.metaDescription}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            className={`px-6 py-3 rounded-xl border text-xs uppercase tracking-wider font-semibold ${
              isDark
                ? "border-white/10 text-zinc-300 hover:bg-zinc-900"
                : "border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-warm-brown text-white text-xs uppercase tracking-wider font-semibold hover:opacity-90 disabled:opacity-50"
          >
            <FiSave /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
