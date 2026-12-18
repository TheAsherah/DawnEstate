"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { FiArrowLeft, FiMail, FiLock, FiUser } from "react-icons/fi";
import { StaffregisterAPI } from "@/services/user.service";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await StaffregisterAPI(name, "", email, password);
      toast.success(res?.data?.message || "Account created! Please sign in.");
      router.push("/login");
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080F1C] text-white flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101B2C] p-8 sm:p-10 shadow-2xl space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs text-[#C6A66B] hover:text-[#E0C38D] uppercase tracking-widest"
        >
          <FiArrowLeft /> Back to Login
        </Link>

        <div>
          <h1 className="text-3xl font-serif text-white">Create Account</h1>
          <p className="mt-2 text-sm text-gray-400">
            Register an account for Dawn Estate management access.
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <div className="relative">
            <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
            <input
              type="text"
              required
              minLength={2}
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-14 rounded-lg border border-white/10 bg-[#0B1524] pl-12 pr-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#C6A66B]/60"
            />
          </div>

          <div className="relative">
            <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-14 rounded-lg border border-white/10 bg-[#0B1524] pl-12 pr-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#C6A66B]/60"
            />
          </div>

          <div className="relative">
            <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-14 rounded-lg border border-white/10 bg-[#0B1524] pl-12 pr-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#C6A66B]/60"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 rounded-lg bg-[#C6A66B] text-[#101827] text-sm font-semibold hover:bg-[#D8BB83] transition-all disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>
      </div>
    </main>
  );
}
