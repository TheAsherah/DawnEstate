import { API_BASE_URL, SITE_URL } from "@/utils/apiConfig";

export default async function sitemap() {
  const staticRoutes = [
    "",
    "/properties",
    "/location-saisonniere",
    "/add-property",
    "/blog",
    "/contact",
    "/help",
    "/privacy-policy",
    "/terms-of-service",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
  }));

  let propertyRoutes = [];
  let blogRoutes = [];

  try {
    const propRes = await fetch(`${API_BASE_URL}/api/properties/`, {
      next: { revalidate: 3600 },
    });
    if (propRes.ok) {
      const properties = await propRes.json();
      if (Array.isArray(properties)) {
        propertyRoutes = properties
          .filter((p) => p?.slug)
          .map((p) => ({
            url: `${SITE_URL}/properties/${p.slug}`,
            lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          }));
      }
    }
  } catch {
    // Ignore sitemap fetch failure during offline builds
  }

  try {
    const blogRes = await fetch(`${API_BASE_URL}/api/blog/`, {
      next: { revalidate: 3600 },
    });
    if (blogRes.ok) {
      const blogs = await blogRes.json();
      if (Array.isArray(blogs)) {
        blogRoutes = blogs
          .filter((b) => b?.slug)
          .map((b) => ({
            url: `${SITE_URL}/blog/${b.slug}`,
            lastModified: b.updatedAt ? new Date(b.updatedAt) : new Date(),
          }));
      }
    }
  } catch {
    // Ignore sitemap fetch failure during offline builds
  }

  return [...staticRoutes, ...propertyRoutes, ...blogRoutes];
}
