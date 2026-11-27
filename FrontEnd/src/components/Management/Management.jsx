"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  FiPlusCircle,
  FiList,
  FiLogOut,
  FiCpu,
  FiInbox,
  FiShield,
} from "react-icons/fi";
import { logout } from "@/redux/slices/adminSlice";
import { setLanguage } from "@/redux/slices/languageSlice";
import { translations } from "@/i18n/translations";

// Components
import AddBlog from "./AddBlog/AddBlog";
import ShowRequests from "./ShowRequests/ShowRequests";
import AddProductCMS from "./Addproduct/AddProduct";
import ShowProductRequests from "./ShowProducts/ShowProducts";
import AddAIBlogCMS from "./Addaiblog/Addaiblog";
import SubmissionsTable from "./Submissions/SubmissionsTable";
import ManageAdmins from "./Admins/ManageAdmins";

const emptySubscribe = () => () => {};

const Management = () => {
  const [activeTab, setActiveTab] = useState("Submissions");
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const loggedIn = useSelector((state) => state.admin.loggedIn);
  const authHydrated = useSelector((state) => state.admin.hydrated);
  const role = useSelector((state) => state.admin.role) || "admin";
  const username = useSelector((state) => state.admin.username);
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";
  const router = useRouter();
  const dispatch = useDispatch();

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  useEffect(() => {
    if (isMounted && authHydrated && !loggedIn) {
      toast.warning("Please login to access the dashboard");
      router.push("/login");
    }
  }, [loggedIn, authHydrated, router, isMounted]);

  if (!isMounted || !authHydrated) return null;
  if (!loggedIn) return null;

  const isSuperAdmin = role === "super-admin";

  const handleLogout = () => {
    dispatch(logout());
    toast.info(t("logout"));
    router.push("/login");
  };

  const tabs = [
    { id: "Submissions", label: t("dashTabLeads"), icon: <FiInbox /> },
    ...(isSuperAdmin
      ? [{ id: "Admins", label: t("dashTabAdmins"), icon: <FiShield /> }]
      : []),
    { id: "Add Product", label: t("dashTabCreateProperty"), icon: <FiPlusCircle /> },
    { id: "Show Products", label: t("dashTabShowProperties"), icon: <FiList /> },
    { id: "Add blog", label: t("dashTabCreateBlog"), icon: <FiPlusCircle /> },
    { id: "AI Blog", label: t("dashTabAIBlog"), icon: <FiCpu /> },
    { id: "Show Blogs", label: t("dashTabShowBlogs"), icon: <FiList /> },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case "Submissions":
        return <SubmissionsTable />;
      case "Admins":
        return <ManageAdmins />;
      case "Add blog":
        return <AddBlog />;
      case "AI Blog":
        return <AddAIBlogCMS />;
      case "Show Blogs":
        return <ShowRequests />;
      case "Show Products":
        return <ShowProductRequests />;
      case "Add Product":
        return <AddProductCMS />;
      default:
        return <SubmissionsTable />;
    }
  };

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      lang={language}
      className={`min-h-screen transition-colors duration-300 ${
        isDark
          ? "bg-[#080808] text-white"
          : "bg-[#F5F2EC] text-[#29251F]"
      }`}
      style={{ "--brand-gold": gold }}
    >
      {/* Dashboard Header */}
      <header
        className={`border-b transition-colors ${
          isDark
            ? "bg-[#101010] border-white/10"
            : "bg-[#FCFAF6] border-[#DED6C9]"
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-6 py-8">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-4 flex-wrap">
                  <h1 className="text-2xl font-serif tracking-[0.15em]">
                    DAWN ESTATE MANAGEMENT
                  </h1>
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 border text-[9px] font-bold uppercase tracking-[0.25em]"
                    style={{ borderColor: gold, color: gold }}
                  >
                    <FiShield className="w-3 h-3" />
                    {isSuperAdmin ? t("dashSuperAdmin") : t("dashAdmin")}
                  </span>
                </div>
                <p
                  className={`text-[10px] uppercase tracking-[0.25em] mt-2 ${
                    isDark ? "text-white/50" : "text-[#746E64]"
                  }`}
                >
                  {username ? `${username} · ` : ""}
                  {t("dashSubtitle")}
                </p>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto">
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => dispatch(setLanguage(e.target.value))}
                  className={`text-xs uppercase tracking-widest border px-3 py-2.5 outline-none cursor-pointer ${
                    isDark
                      ? "bg-[#151515] border-white/15 text-white"
                      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F]"
                  }`}
                >
                  <option value="en">EN</option>
                  <option value="fr">FR</option>
                  <option value="ar">AR</option>
                </select>

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`flex items-center gap-2 px-5 py-2.5 border text-[10px] uppercase tracking-[0.3em] font-medium transition-colors cursor-pointer ${
                    isDark
                      ? "border-red-500/30 text-red-400 hover:bg-red-500/10"
                      : "border-red-300 text-red-600 hover:bg-red-50"
                  }`}
                >
                  <FiLogOut /> {t("dashSignOut")}
                </button>
              </div>
            </div>

            {/* Tab Switcher */}
            <nav
              className={`flex flex-wrap p-1.5 w-fit border transition-colors ${
                isDark
                  ? "bg-[#080808] border-white/10"
                  : "bg-[#F5F2EC] border-[#DED6C9]"
              }`}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 px-4 py-2.5 text-[10px] uppercase tracking-[0.25em] font-medium transition-all duration-200 cursor-pointer ${
                    activeTab === tab.id
                      ? "text-white"
                      : isDark
                      ? "text-white/55 hover:text-white"
                      : "text-[#746E64] hover:text-[#29251F]"
                  }`}
                >
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0"
                      style={{ backgroundColor: gold }}
                      transition={{ type: "spring", duration: 0.45 }}
                    />
                  )}
                  <span className="relative z-10 text-sm">{tab.icon}</span>
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Content Area */}
      <main className="max-w-[1400px] mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Management;
