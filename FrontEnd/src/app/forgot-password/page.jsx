"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import { FiArrowLeft, FiMail, FiLock } from "react-icons/fi";
import { forgotPasswordAPI, resetPasswordAPI } from "@/services/user.service";

function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userIdParam = searchParams.get("userId");
  const otpParam = searchParams.get("otp");

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const isResetMode = Boolean(userIdParam && otpParam);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await forgotPasswordAPI(email);
      toast.success(res.data?.message || "Password reset email sent!");
      setSent(true);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not send password reset email."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await resetPasswordAPI(userIdParam, otpParam, newPassword);
      toast.success(res.data?.message || "Password updated successfully!");
      router.push("/login");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to reset password."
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
          <h1 className="text-3xl font-serif text-white">
            {isResetMode ? "Set New Password" : "Forgot Password"}
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            {isResetMode
              ? "Enter a new password for your Dawn Estate account."
              : "Enter your account email and we will send you a password reset link."}
          </p>
        </div>

        {isResetMode ? (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-14 rounded-lg border border-white/10 bg-[#0B1524] pl-12 pr-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#C6A66B]/60"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-lg bg-[#C6A66B] text-[#101827] text-sm font-semibold hover:bg-[#D8BB83] transition-all disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        ) : sent ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            Check your inbox for your password reset link and OTP.
          </div>
        ) : (
          <form onSubmit={handleRequestOTP} className="space-y-5">
            <div className="relative">
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-14 rounded-lg border border-white/10 bg-[#0B1524] pl-12 pr-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-[#C6A66B]/60"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-lg bg-[#C6A66B] text-[#101827] text-sm font-semibold hover:bg-[#D8BB83] transition-all disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#080F1C] text-white flex items-center justify-center">
          Loading...
        </main>
      }
    >
      <ForgotPasswordForm />
    </Suspense>
  );
}
