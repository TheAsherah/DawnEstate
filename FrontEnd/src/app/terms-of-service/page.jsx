import { Header } from "@/components/home/Header";
import { Footer } from "@/components/home/Footer";
import { Scale, ShieldCheck, Globe } from "lucide-react";
import React from "react";

export const metadata = {
  title: "Terms of Service | Dawn Estate Marrakech",
  description:
    "Review the Terms of Service governing property listings, advisory consultations, and use of the Dawn Estate website.",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.dawnestate.com/terms-of-service" },
};

export default function TermsOfService() {
  const lastUpdated = "November 2026";

  return (
    <>
      <Header />
      <main className="bg-background min-h-screen pt-32 pb-24 text-foreground">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="border-b border-border pb-10 mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted border border-border mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-warm-brown" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-warm-brown">
                Legal Terms
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-serif tracking-tight leading-none mb-3">
              Terms of Service
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-muted-foreground tracking-wider uppercase">
              <span>Effective Date: {lastUpdated}</span>
              <span>•</span>
              <span>Jurisdiction: Marrakech, Morocco</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-2">
              <Globe className="text-warm-brown" size={22} />
              <h2 className="text-xs font-bold uppercase tracking-wider">
                Curated Listings
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Property details, pricing, and availability are subject to verification and prior sale or rental.
              </p>
            </div>

            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-2">
              <ShieldCheck className="text-warm-brown" size={22} />
              <h2 className="text-xs font-bold uppercase tracking-wider">
                Verified Submissions
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All owner-submitted listings are reviewed by Dawn Estate before publication.
              </p>
            </div>

            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-2">
              <Scale className="text-warm-brown" size={22} />
              <h2 className="text-xs font-bold uppercase tracking-wider">
                Advisory Standards
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Transactions are finalized through formal Moroccan notarial and legal agreements.
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-3">
              <h2 className="text-lg font-serif font-bold pb-2 border-b border-border">
                1. Use of Website
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                By accessing Dawn Estate, you agree to use the platform solely for legitimate property browsing, valuation inquiries, or listing submissions.
              </p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-3">
              <h2 className="text-lg font-serif font-bold pb-2 border-b border-border">
                2. Property Information Accuracy
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                While Dawn Estate strives to maintain accurate descriptions, dimensions, and pricing, listings are informational and do not constitute a binding offer.
              </p>
            </div>

            <div className="bg-card p-8 rounded-2xl border border-border shadow-sm space-y-2">
              <h3 className="text-sm font-bold uppercase text-warm-brown">
                Questions About These Terms?
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Contact our advisory desk at{" "}
                <a href="mailto:contact@dawnestate.com" className="text-warm-brown font-bold underline">
                  contact@dawnestate.com
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
