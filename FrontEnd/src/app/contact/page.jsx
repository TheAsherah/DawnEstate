import { CTA } from "@/components/home/CTA";
import { Footer } from "@/components/home/Footer";
import { Header } from "@/components/home/Header";
import React from "react";

export const metadata = {
  title: "Contact Dawn Estate | Luxury Real Estate Marrakech",
  description:
    "Get in touch with Dawn Estate's luxury real estate advisors in Marrakech for property viewings, acquisitions, rentals, and private valuations.",
  keywords: [
    "Contact Dawn Estate",
    "Marrakech luxury real estate agency",
    "Villas Marrakech contact",
    "Real estate advisor Morocco",
  ],
  authors: [{ name: "Dawn Estate Advisory Team" }],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Contact Dawn Estate | Marrakech Luxury Real Estate",
    description:
      "Connect with our Marrakech real estate advisors for exclusive listings, viewings, and bespoke valuations.",
    url: "https://www.dawnestate.com/contact",
    siteName: "Dawn Estate",
    type: "website",
    locale: "en_US",
  },
  alternates: {
    canonical: "https://www.dawnestate.com/contact",
  },
};

export default function ContactPage() {
  return (
    <div>
      <Header />
      <CTA />
      <Footer />
    </div>
  );
}
