"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  UserPlus,
  Shield,
  ShieldAlert,
  Edit3,
  Trash2,
  Ban,
  CheckCircle2,
  X,
  Loader2,
} from "lucide-react";
import {
  getAdminsAPI,
  createAdminAPI,
  updateAdminAPI,
  toggleSuspendAdminAPI,
  deleteAdminAPI,
} from "@/services/admin.service";
import { translations } from "@/i18n/translations";

export default function ManageAdmins() {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const currentRole = useSelector((state) => state.admin.role);
  const currentAdminId = useSelector((state) => state.admin.adminId);
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin",
  });

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminsAPI();
      setAdmins(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentRole === "super-admin") {
      loadAdmins();
    } else {
      setLoading(false);
    }
  }, [currentRole, loadAdmins]);

  const cardClass = isDark
    ? "bg-[#101010] border-white/10 text-white"
    : "bg-[#FCFAF6] border-[#E5DED2] text-[#29251F]";

  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";

  if (currentRole !== "super-admin") {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-5">
        <div className="w-16 h-16 mx-auto border border-red-500/30 flex items-center justify-center text-red-400">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-serif">{t("adminsRestrictedTitle")}</h2>
        <p className={`text-xs tracking-wider leading-relaxed ${mutedClass}`}>
          {t("adminsRestrictedDesc")}
        </p>
      </div>
    );
  }

  const openAddModal = () => {
    setEditingAdmin(null);
    setForm({ name: "", email: "", password: "", role: "admin" });
    setModalOpen(true);
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      role: admin.role || "admin",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingAdmin) {
        const payload = {
          name: form.name,
          email: form.email,
          role: form.role,
        };
        if (form.password.trim()) {
          payload.password = form.password;
        }
        await updateAdminAPI(editingAdmin._id, payload);
        toast.success(t("success"));
      } else {
        await createAdminAPI(form);
        toast.success(t("success"));
      }
      setModalOpen(false);
      loadAdmins();
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSuspend = async (admin) => {
    const promptMsg =
      admin.status === "suspended"
        ? `${t("adminsConfirmReactivate")} ${admin.name}?`
        : `${t("adminsConfirmSuspend")} ${admin.name}?`;
    if (!window.confirm(promptMsg)) return;
    try {
      const res = await toggleSuspendAdminAPI(admin._id);
      toast.success(res.data?.message || t("success"));
      loadAdmins();
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const handleDelete = async (admin) => {
    if (!window.confirm(`${t("adminsConfirmDelete")} ${admin.name}?`)) {
      return;
    }
    try {
      await deleteAdminAPI(admin._id);
      toast.info(t("success"));
      loadAdmins();
    } catch (err) {
      toast.error(err?.response?.data?.message || t("error"));
    }
  };

  const inputClass = `w-full h-12 px-4 border text-xs tracking-wider outline-none focus:border-[var(--brand-gold)] ${
    isDark
      ? "bg-[#151515] border-white/10 text-white placeholder:text-white/25"
      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F] placeholder:text-[#A39A8D]"
  }`;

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
            {t("adminsEyebrow")}
          </span>
          <h2 className="text-3xl font-serif">{t("adminsTitle")}</h2>
          <p className={`text-xs tracking-wider font-light ${mutedClass}`}>
            {t("adminsSubtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2.5 px-6 py-3.5 text-white text-[10px] uppercase tracking-[0.35em] font-bold transition-opacity hover:opacity-90 cursor-pointer"
          style={{ backgroundColor: gold }}
        >
          <UserPlus className="w-4 h-4" />
          {t("adminsAddBtn")}
        </button>
      </div>

      {/* Admins Table */}
      <div className={`border overflow-hidden ${cardClass}`}>
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: gold }} />
            <span className={`text-[10px] uppercase tracking-[0.3em] ${mutedClass}`}>
              {t("adminsLoading")}
            </span>
          </div>
        ) : admins.length === 0 ? (
          <div className={`py-24 text-center text-[10px] uppercase tracking-[0.3em] ${mutedClass}`}>
            {t("adminsEmpty")}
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
                  <th className="py-4 px-5">{t("adminsColName")}</th>
                  <th className="py-4 px-5">{t("adminsColEmail")}</th>
                  <th className="py-4 px-5">{t("adminsColRole")}</th>
                  <th className="py-4 px-5">{t("adminsColStatus")}</th>
                  <th className="py-4 px-5">{t("adminsColCreated")}</th>
                  <th className={`py-4 px-5 ${isRTL ? "text-left" : "text-right"}`}>
                    {t("adminsColActions")}
                  </th>
                </tr>
              </thead>
              <tbody
                className={`divide-y text-xs ${
                  isDark ? "divide-white/10" : "divide-[#E5DED2]"
                }`}
              >
                {admins.map((admin) => {
                  const isSelf = String(admin._id) === String(currentAdminId);
                  const isSuspended = admin.status === "suspended";

                  return (
                    <tr
                      key={admin._id}
                      className={`transition-colors ${
                        isDark ? "hover:bg-white/[0.02]" : "hover:bg-[#F5F2EC]/60"
                      }`}
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-serif text-base">{admin.name}</span>
                          {isSelf && (
                            <span
                              className="text-[9px] px-2 py-0.5 border uppercase tracking-widest font-semibold"
                              style={{ borderColor: gold, color: gold }}
                            >
                              {t("adminsYou")}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className={`py-4 px-5 ${mutedClass}`}>{admin.email}</td>

                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 border text-[9px] uppercase tracking-[0.2em] font-semibold ${
                            admin.role === "super-admin"
                              ? isDark
                                ? "border-[#B6A17E]/50 bg-[#B6A17E]/15 text-[#B6A17E]"
                                : "border-[#927750]/50 bg-[#927750]/12 text-[#927750]"
                              : borderClass
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          {admin.role === "super-admin"
                            ? t("dashSuperAdmin")
                            : t("dashAdmin")}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 border text-[9px] uppercase tracking-[0.2em] font-semibold ${
                            isSuspended
                              ? "border-red-500/35 bg-red-500/10 text-red-400"
                              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-500"
                          }`}
                        >
                          {isSuspended ? (
                            <Ban className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {isSuspended ? t("adminsSuspended") : t("adminsActive")}
                        </span>
                      </td>

                      <td className={`py-4 px-5 ${mutedClass}`}>
                        {admin.createdAt
                          ? new Date(admin.createdAt).toLocaleDateString(dateLocale)
                          : "—"}
                      </td>

                      <td className={`py-4 px-5 ${isRTL ? "text-left" : "text-right"}`}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(admin)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-[10px] uppercase tracking-[0.2em] transition-colors cursor-pointer ${borderClass} hover:border-[var(--brand-gold)]`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            {t("adminsEdit")}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleSuspend(admin)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-[10px] uppercase tracking-[0.2em] transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${
                              isSuspended
                                ? "border-emerald-500/35 text-emerald-500 hover:bg-emerald-500/10"
                                : "border-amber-500/35 text-amber-500 hover:bg-amber-500/10"
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {isSuspended
                              ? t("adminsReactivate")
                              : t("adminsSuspend")}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleDelete(admin)}
                            className="p-2 border border-red-500/35 text-red-400 hover:bg-red-500/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            title={t("delete")}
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

      {/* Add / Edit Admin Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md border p-8 space-y-6 shadow-2xl ${cardClass}`}>
            <div className={`flex items-center justify-between pb-4 border-b ${borderClass}`}>
              <h3 className="text-2xl font-serif">
                {editingAdmin ? t("adminsModalEdit") : t("adminsModalAdd")}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={`p-2 border ${borderClass} cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className={`block text-[10px] uppercase tracking-[0.25em] mb-2 ${mutedClass}`}>
                  {t("adminsFullNameLabel")}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Karim Benali"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-[0.25em] mb-2 ${mutedClass}`}>
                  {t("adminsEmailLabel")}
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="admin@dawnestate.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-[0.25em] mb-2 ${mutedClass}`}>
                  {t("adminsPasswordLabel")}{" "}
                  {editingAdmin ? t("adminsPasswordOptional") : "*"}
                </label>
                <input
                  type="password"
                  required={!editingAdmin}
                  minLength={editingAdmin ? undefined : 6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block text-[10px] uppercase tracking-[0.25em] mb-2 ${mutedClass}`}>
                  {t("adminsRoleLabel")}
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={inputClass}
                >
                  <option value="admin">{t("dashAdmin")}</option>
                  <option value="super-admin">{t("dashSuperAdmin")}</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={`px-6 py-3 border text-[10px] uppercase tracking-[0.3em] font-medium cursor-pointer ${borderClass}`}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 text-white text-[10px] uppercase tracking-[0.3em] font-bold disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: gold }}
                >
                  {submitting
                    ? t("adminsSaving")
                    : editingAdmin
                    ? t("adminsUpdateBtn")
                    : t("adminsCreateBtn")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
