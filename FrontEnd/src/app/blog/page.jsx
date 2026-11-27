import BlogPage from "@/components/blog/Blogpage";

export const metadata = {
  title: "Dawn Estate Journal | Marrakech Luxury Real Estate Insights",
  description:
    "Explore market insights, architectural guides, and investment perspectives for luxury villas, riads, and residences in Marrakech.",
  keywords: [
    "Marrakech real estate blog",
    "Luxury villas Marrakech",
    "Morocco property investment",
    "Dawn Estate journal",
  ],
  authors: [{ name: "Dawn Estate Editorial" }],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://www.dawnestate.com/blog",
  },
  openGraph: {
    title: "Dawn Estate Journal | Marrakech Real Estate Insights",
    description:
      "Market analysis, buying guides, and architectural stories from Marrakech's luxury property market.",
    url: "https://www.dawnestate.com/blog",
    type: "website",
    locale: "en_US",
    siteName: "Dawn Estate",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Blog",
      "@id": "https://www.dawnestate.com/blog/#blog",
      url: "https://www.dawnestate.com/blog",
      name: "Dawn Estate Journal & Insights",
      description:
        "Luxury real estate insights, investment guides, and architectural stories in Marrakech.",
      publisher: {
        "@type": "Organization",
        name: "Dawn Estate",
        url: "https://www.dawnestate.com",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://www.dawnestate.com/blog/#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://www.dawnestate.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Journal & Insights",
          item: "https://www.dawnestate.com/blog",
        },
      ],
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="bg-background min-h-screen text-foreground antialiased">
        <BlogPage />
      </main>
    </>
  );
}
