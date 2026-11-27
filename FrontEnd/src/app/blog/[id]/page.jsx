import BlogContent from "@/components/blog/BlogC";
import { Footer } from "@/components/home/Footer";
import { Header } from "@/components/home/Header";
import { API_BASE_URL, SITE_URL } from "@/utils/apiConfig";

async function fetchBlogData(slug) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/blog/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Error fetching blog post:", error);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;

  if (!id) {
    return {
      title: "Article Not Found | Dawn Estate Journal",
      description: "The requested article does not exist.",
    };
  }

  const blog = await fetchBlogData(id);
  const baseUrl = SITE_URL;

  if (!blog) {
    return {
      title: "Article Not Found | Dawn Estate Journal",
      description: "The requested article does not exist.",
    };
  }

  const title = `${blog.metaTitle || blog.postTitle || blog.title} | Dawn Estate Journal`;
  const description = (
    blog.metaDescription ||
    blog.description ||
    blog.content?.replace(/<[^>]*>/g, "").substring(0, 160) ||
    "Read luxury real estate insights and Marrakech property guides from Dawn Estate."
  ).slice(0, 160);

  const imageUrl = blog.image?.url || `${baseUrl}/hero-desktop.webp`;
  const articleUrl = `${baseUrl}/blog/${id}`;

  return {
    title,
    description,
    alternates: {
      canonical: articleUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: articleUrl,
      siteName: "Dawn Estate",
      type: "article",
      locale: "en_US",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: blog.featuredImageAlt || title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
    metadataBase: new URL(baseUrl),
  };
}

export default async function BlogDetailPage({ params }) {
  const resolvedParams = await params;
  const decodedSlug = resolvedParams?.id;

  const blog = decodedSlug ? await fetchBlogData(decodedSlug) : null;

  if (!blog) {
    return (
      <div className="bg-background min-h-screen text-foreground flex flex-col justify-between">
        <Header />
        <main className="py-40 text-center container mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-warm-brown block mb-2">
            404 — Article Missing
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif tracking-tight mb-6">
            Article Not Found
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-8 font-medium">
            The article you are looking for has been archived or moved.
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.postTitle || blog.title,
    description: blog.metaDescription || "",
    image: [blog.image?.url || `${SITE_URL}/hero-desktop.webp`],
    datePublished: blog.publishedAt || blog.createdAt,
    dateModified: blog.updatedAt || blog.createdAt,
    author: {
      "@type": "Organization",
      name: "Dawn Estate",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "Dawn Estate",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${decodedSlug}`,
    },
  };

  return (
    <div className="bg-[#FAFAFF] min-h-screen text-[#0F1115] antialiased flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Header />
      <main className="flex-1 pb-32 pt-28">
        <BlogContent blog={blog} />
      </main>
      <Footer />
    </div>
  );
}
