// generate-sitemap.js
const fs = require("fs");
const path = require("path");

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.dawnestate.com";
const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://backend-dawn.vercel.app";

const generateSitemap = async () => {
  try {
    console.log("Fetching properties and blogs from API...");

    const [blogRes, propRes] = await Promise.all([
      fetch(`${apiBase}/api/blog/`),
      fetch(`${apiBase}/api/properties/`),
    ]);

    const blogs = blogRes.ok ? await blogRes.json() : [];
    const properties = propRes.ok ? await propRes.json() : [];

    const staticPages = [
      "",
      "properties",
      "add-property",
      "blog",
      "contact",
      "help",
      "terms-of-service",
      "privacy-policy",
    ];

    const blogPages = (Array.isArray(blogs) ? blogs : [])
      .filter((b) => b?.slug)
      .map((b) => `blog/${b.slug.replace(/\s+/g, "-")}`);

    const propertyPages = (Array.isArray(properties) ? properties : [])
      .filter((p) => p?.slug)
      .map((p) => `properties/${p.slug.replace(/\s+/g, "-")}`);

    const allPages = [...staticPages, ...propertyPages, ...blogPages];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages
  .map(
    (page) => `  <url>
    <loc>${siteUrl}/${page}</loc>
  </url>`
  )
  .join("\n")}
</urlset>`;

    const filePath = path.join(process.cwd(), "public", "sitemap.xml");
    fs.writeFileSync(filePath, sitemap, "utf8");

    console.log("Sitemap generated successfully at:", filePath);
  } catch (error) {
    console.error("Error generating sitemap:", error);
  }
};

generateSitemap();
