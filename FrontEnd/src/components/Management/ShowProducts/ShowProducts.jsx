"use client";

import {
  acceptPropertyAPI,
  getPropertiesAPI,
  rejectPropertyAPI,
  updatePropertyAPI,
} from "@/services/user.service";
import { translations } from "@/i18n/translations";
import { AVAILABILITY_STATUSES, STATUS_LABEL_KEYS } from "@/utils/propertyStatus";
import { getPropertyDisplayPrice } from "@/utils/propertyPricing";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FiEdit3, FiCheckCircle, FiTrash2, FiCalendar } from "react-icons/fi";
import EditPropertyCMS from "./EditPropertyCMS";
import PropertyCalendarCMS from "./PropertyCalendarCMS";

const ShowPropertyRequests = () => {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [propertyData, setPropertyData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPropertyId, setEditingPropertyId] = useState(null);
  const [calendarPropertyId, setCalendarPropertyId] = useState(null);

  useEffect(() => {
    getAllPropertyRequests();
  }, []);

  const getAllPropertyRequests = async () => {
    setIsLoading(true);
    try {
      const response = await getPropertiesAPI();
      setPropertyData(response.data);
    } catch (err) {
      console.error("Error fetching properties:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async (id) => {
    try {
      await acceptPropertyAPI(id);
      toast.success("Property approved and published!");
      getAllPropertyRequests();
    } catch (err) {
      toast.error("Failed to approve property");
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this property?")) return;
    try {
      await rejectPropertyAPI(id);
      toast.info("Property deleted");
      getAllPropertyRequests();
    } catch (err) {
      toast.error("Failed to delete property");
      console.error(err);
    }
  };

  const handleAvailabilityChange = async (id, availabilityStatus) => {
    const previous = propertyData;
    // Optimistic update, rolled back if the request fails.
    setPropertyData((list) =>
      list.map((p) => (p._id === id ? { ...p, availabilityStatus } : p))
    );
    try {
      await updatePropertyAPI(id, { availabilityStatus });
      toast.success(t(STATUS_LABEL_KEYS[availabilityStatus]));
    } catch (err) {
      setPropertyData(previous);
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const handleEditClick = (id) => {
    setEditingPropertyId(id);
  };

  if (editingPropertyId) {
    return (
      <EditPropertyCMS 
        propertyId={editingPropertyId} 
        onBack={() => {
          setEditingPropertyId(null);
          getAllPropertyRequests();
        }} 
      />
    );
  }

  if (calendarPropertyId) {
    return (
      <PropertyCalendarCMS
        propertyId={calendarPropertyId}
        onBack={() => {
          setCalendarPropertyId(null);
          getAllPropertyRequests();
        }}
      />
    );
  }

  return (
    <div className={`w-[95%] max-w-7xl mx-auto p-6 transition-colors duration-300 ${isDark ? "text-zinc-100" : "text-slate-800"}`}>
      <div className="mb-8 flex items-center justify-between border-b border-white/10 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-warm-brown via-[#dfc29e] to-warm-brown">
            Property Management Portfolio
          </h2>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400 mt-1">
            Review, approve, or edit listed luxury properties
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-zinc-500 uppercase tracking-widest text-xs">
          Loading properties...
        </div>
      ) : propertyData.length === 0 ? (
        <div className="text-center py-20 text-zinc-500 uppercase tracking-widest text-xs">
          No properties found.
        </div>
      ) : (
        <div className="space-y-4">
          {propertyData.map((property) => (
            <div
              key={property._id}
              className={`flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl border transition-all gap-4 backdrop-blur-md ${
                isDark 
                  ? "bg-zinc-950/70 border-white/10 hover:border-[#c5a880]/40 shadow-[0_4px_20px_rgba(0,0,0,0.4)]" 
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/10 shrink-0">
                  <Image
                    fill
                    src={property.mainImage?.url || "/hero-desktop.webp"}
                    alt={property.title}
                    className="object-cover"
                    unoptimized
                  />
                </div>

                <div>
                  <h3 className="text-sm font-serif font-bold tracking-wide">
                    {property.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-zinc-400 uppercase tracking-wider">
                    <span>{property.city || "Marrakech"}</span>
                    <span>•</span>
                    <span className="text-warm-brown font-semibold">
                      {getPropertyDisplayPrice(property, t).fullText}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end flex-wrap">
                <select
                  aria-label={t("availabilityStatusLabel")}
                  value={property.availabilityStatus || "available"}
                  onChange={(e) =>
                    handleAvailabilityChange(property._id, e.target.value)
                  }
                  className={`px-3 py-2 rounded-xl border text-xs uppercase tracking-wider font-semibold outline-none cursor-pointer ${
                    (property.availabilityStatus || "available") === "available"
                      ? "border-emerald-500/30 text-emerald-400 bg-emerald-600/10"
                      : "border-red-500/30 text-red-400 bg-red-600/10"
                  }`}
                >
                  {AVAILABILITY_STATUSES.map((s) => (
                    <option
                      key={s}
                      value={s}
                      className={isDark ? "bg-zinc-900 text-white" : ""}
                    >
                      {t(STATUS_LABEL_KEYS[s])}
                    </option>
                  ))}
                </select>
                {(property.prestation === "rent" ||
                  property.category === "daily-renting" ||
                  property.pricingMode === "calendar") && (
                  <button
                    onClick={() => setCalendarPropertyId(property._id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-500/30 rounded-xl text-xs uppercase tracking-wider font-semibold transition-all cursor-pointer"
                  >
                    <FiCalendar className="w-3.5 h-3.5" /> {t("calendarManageBtn")}
                  </button>
                )}
                <button
                  onClick={() => handleEditClick(property._id)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-xl text-xs uppercase tracking-wider font-semibold transition-all"
                >
                  <FiEdit3 className="w-3.5 h-3.5" /> Edit
                </button>

                <button
                  onClick={() => handleAccept(property._id)}
                  disabled={property.accepted}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs uppercase tracking-wider font-semibold transition-all ${
                    property.accepted
                      ? "bg-zinc-800 text-zinc-500 border border-white/5 cursor-not-allowed"
                      : "bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30"
                  }`}
                >
                  <FiCheckCircle className="w-3.5 h-3.5" /> {property.accepted ? "Approved" : "Accept"}
                </button>

                <button
                  onClick={() => handleDelete(property._id)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-xl text-xs uppercase tracking-wider font-semibold transition-all"
                >
                  <FiTrash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShowPropertyRequests;