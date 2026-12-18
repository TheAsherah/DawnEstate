import { Header } from "@/components/home/Header";
import { Footer } from "@/components/home/Footer";
import React from "react";
import { ShieldCheck, Lock, Eye, Mail, MapPin } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Dawn Estate Marrakech",
  description:
    "Read Dawn Estate's Privacy Policy to learn how we protect client inquiries, property listing information, and personal contact data.",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.dawnestate.com/privacy-policy" },
};

export default function PrivacyPolicy() {
  const lastUpdated = "November 2026";

  return (
    <>
      <Header />
      <main className="bg-background min-h-screen pt-32 pb-24 text-foreground">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="border-b border-border pb-10 mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted border border-border mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-warm-brown" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-warm-brown">
                Privacy &amp; Confidentiality
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-serif tracking-tight leading-none mb-3">
              Privacy Policy
            </h1>
            <p className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
              Effective Date: {lastUpdated}
            </p>
          </div>

          <div className="space-y-10">
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              At <strong className="text-foreground">Dawn Estate</strong>, we respect your discretion and protect the personal contact details, viewing inquiries, and property information you share with our Marrakech advisory team.
            </p>

            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-4">
              <div className="flex items-center gap-3 pb-2 border-b border-border">
                <Eye size={20} className="text-warm-brown" />
                <h2 className="text-lg font-serif font-bold tracking-wide">
                  1. Information We Collect
                </h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We collect information you voluntarily provide when requesting property valuations, scheduling private viewings, submitting a listing, or contacting our advisors (name, email, phone number, and property details).
              </p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-4">
              <div className="flex items-center gap-3 pb-2 border-b border-border">
                <Lock size={20} className="text-warm-brown" />
                <h2 className="text-lg font-serif font-bold tracking-wide">
                  2. How We Use Your Data
                </h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your data is used strictly to respond to real estate inquiries, arrange viewings, review submitted properties, and deliver requested advisory services. We never sell or lease client lists to third parties.
              </p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-4">
              <div className="flex items-center gap-3 pb-2 border-b border-border">
                <ShieldCheck size={20} className="text-warm-brown" />
                <h2 className="text-lg font-serif font-bold tracking-wide">
                  3. Data Rights &amp; Contact
                </h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                To request access to, correction of, or removal of your personal information, please contact our team:
              </p>
              <div className="pt-2 space-y-2 text-sm font-semibold">
                <p className="flex items-center gap-2">
                  <Mail size={14} className="text-warm-brown" />
                  <a href="mailto:contact@dawnestate.com" className="text-warm-brown hover:underline">
                    contact@dawnestate.com
                  </a>
                </p>
                <p className="flex items-start gap-2 pt-1 text-muted-foreground font-normal">
                  <MapPin size={14} className="text-warm-brown flex-shrink-0 mt-0.5" />
                  <span>Hivernage, Marrakech, Morocco</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
