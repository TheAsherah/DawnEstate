const { Blog } = require("../models/Blog");
const Blogger = require("../models/User");
const Staff = require("../models/Staff");
const BlogService = require("../services/blog.service");
const { cloudinaryUploadImage } = require("../utils/cloudinary");

/** --------------------------------------------------
 *   @desc  create new blog
 *   @route /api/blog
 *   @method post
 *   @access private (only logged user)
 
  --------------------------------------------------  **/
exports.createblogCtrl = async (req, res) => {
  const {
    postTitle,
    content,
    category,
    slug,
    tags,
    metaTitle,
    metaDescription,
    featuredImageAlt,
    galleryMeta,
  } = req.body;

  const user = req.id;

  const featuredImageFile =
    req.files && req.files["featuredImage"]
      ? req.files["featuredImage"][0]
      : null;
  const galleryImageFiles =
    req.files && req.files["galleryImages"] ? req.files["galleryImages"] : [];

  try {
    let blogger = await Staff.findById(user);
    if (!blogger) {
      blogger = await Blogger.findById(user);
      if (!blogger) {
        return res
          .status(403)
          .json({ message: "Access denied. Staff or admin only." });
      }
    }

    if (!postTitle || !content || !featuredImageFile) {
      return res.status(400).json({
        error: "postTitle, content, and featured image are required!",
      });
    }

    let parsedGalleryMeta = [];
    if (galleryMeta) {
      try {
        parsedGalleryMeta = JSON.parse(galleryMeta);
      } catch (err) {
        console.error("Error parsing galleryMeta:", err);
      }
    }

    const uploadedImage = await cloudinaryUploadImage(featuredImageFile, "blogs");

    let uploadedGallery = [];
    if (galleryImageFiles.length > 0) {
      const uploadPromises = galleryImageFiles.map((file) =>
        cloudinaryUploadImage(file, "blogs")
      );
      const results = await Promise.all(uploadPromises);

      uploadedGallery = results.map((result, i) => ({
        url: result.secure_url,
        publicId: result.public_id,
        alt: parsedGalleryMeta[i]?.alt || "",
        index: parsedGalleryMeta[i]?.index
          ? Number(parsedGalleryMeta[i].index)
          : null,
      }));
    }

    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === "string" && tags.trim()
      ? tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    let finalSlug =
      (slug || postTitle)
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || `blog-${Date.now()}`;
    const existingSlug = await Blog.exists({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString(36)}`;
    }

    const newBlog = await BlogService.createBlog({
      title: postTitle,
      slug: finalSlug,
      category,
      tags: parsedTags,
      metaTitle,
      metaDescription,
      featuredImageAlt,
      user,
      image: {
        url: uploadedImage.secure_url,
        publicId: uploadedImage.public_id,
      },
      galleryImages: uploadedGallery,
      content,
    });

    res.status(201).json({ blog: newBlog });
  } catch (error) {
    console.error("Error creating blog:", error);
    res.status(500).json({ message: "Error creating blog", error });
  }
};

/** --------------------------------------------------
 * @desc    Generate an AI Blog Draft (preview & edit before publishing)
 * @route   POST /api/blog/generate-ai-draft
 * @access  Private (logged-in admin/staff)
 -------------------------------------------------- **/
exports.generateAIBlogDraftCtrl = async (req, res) => {
  const { postTitle, instructions = "" } = req.body;
  const user = req.id;

  try {
    let blogger = await Staff.findById(user);
    if (!blogger) {
      blogger = await Blogger.findById(user);
      if (!blogger) {
        return res
          .status(403)
          .json({ message: "Access denied. Staff or admin only." });
      }
    }

    if (!postTitle || !String(postTitle).trim()) {
      return res.status(400).json({
        message: "Post title is required.",
        error: "Post title is required.",
      });
    }

    const cleanTitle = String(postTitle).trim();
    const cleanInstructions = String(instructions || "").trim();

    const recentBlogs = await Blog.find().sort({ createdAt: -1 }).limit(20);
    const internalLinks = recentBlogs.map((blog) => {
      const cleanSlug = (blog.slug || "").replace(/\s+/g, "-").toLowerCase();
      return `https://dawn-estate.com/blog/${cleanSlug}`;
    });

    const instructionsBlock = cleanInstructions
      ? `\n\nAUTHOR INSTRUCTIONS & COMMENTS (FOLLOW CLOSELY):\n${cleanInstructions}\n`
      : "";

    const systemPrompt = `
        You are an expert SEO content strategist and luxury real estate editorial writer for Dawn Estate in Marrakech, Morocco.

        Write a high-quality, original, authoritative article based FIRST AND FOREMOST on the exact title provided: "${cleanTitle}"
        ${instructionsBlock}
        TITLE COVERAGE REQUIREMENT (CRITICAL FOR SEO):
        The article MUST fully and completely address the exact topic stated in the title — not partially, not tangentially. Write in the same language as the title (or the language explicitly requested in the author's instructions).

        BRAND CONTEXT:
        Dawn Estate is a luxury real estate agency in Marrakech, Morocco specializing in villas, riads, residences, and investment properties. Keep educational articles genuinely informative and avoid disguising an ad as an article.

        SEO & STRUCTURE (HTML in "content" field, no <h1>):
        Use <h2> major sections, <h3> subsections, <p> paragraphs, <strong> key concepts, <ul>/<li> lists, and include a helpful FAQ section near the end with 3–5 relevant questions. Aim for ~900–1200 words, prioritizing clarity and value over padding.

        INTERNAL LINKS:
        From the list of existing articles below, select up to 5 topically related links and integrate them naturally if relevant:
        ${internalLinks.join("\n")}

        OUTPUT FORMAT:
        Return ONLY a valid JSON object — no Markdown, no code fences, no extra text. Escape all HTML inside "content".

        {
          "slug": "a-url-friendly-slug",
          "content": "The full HTML formatted content here",
          "metaTitle": "SEO optimized meta title (max 60 chars)",
          "metaDescription": "SEO optimized meta description (max 160 chars)",
          "category": "Suggested Category Based on the Actual Topic",
          "tags": ["relevant-tag-1", "relevant-tag-2", "relevant-tag-3"]
        }
        `;

    const apiKey = process.env.GEMINI_API_KEY;
    const configuredModel = process.env.GEMINI_MODEL;
    const candidateModels = Array.from(
      new Set(
        [
          "gemini-3.1-flash-lite",
          "gemini-3.6-flash",
          "gemini-flash-lite-latest",
          "gemini-3.5-flash-lite",
          configuredModel &&
          !["gemini-2.5-flash", "gemini-2.5-flash-lite"].includes(configuredModel)
            ? configuredModel
            : null,
          "gemini-3.5-flash",
        ].filter(Boolean)
      )
    );

    if (!apiKey) {
      return res.status(500).json({
        message: "GEMINI_API_KEY is not configured",
      });
    }

    let response = null;
    let data = null;
    for (const geminiModel of candidateModels) {
      try {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            signal: AbortSignal.timeout(22000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: cleanInstructions
                        ? `Title: "${cleanTitle}"\n\nAuthor notes & requirements: ${cleanInstructions}`
                        : `The title of the post is: "${cleanTitle}"`,
                    },
                  ],
                },
              ],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );

        data = await response.json();
        if (response.ok) break;
        if (![404, 429, 503].includes(response.status)) break;
      } catch (fetchErr) {
        console.warn(`Gemini model ${geminiModel} timed out or failed:`, fetchErr.message);
        data = { error: { message: fetchErr.message } };
        response = null;
      }
    }

    if (!response || !response.ok) {
      console.error("Gemini API Error:", JSON.stringify(data, null, 2));
      return res.status(response?.status || 502).json({
        message: "Error from Gemini API",
        error: data?.error?.message || "Unknown Gemini API error",
      });
    }

    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!responseText) {
      return res.status(500).json({ message: "Gemini returned an empty response" });
    }

    let aiData;
    try {
      const cleanedJson = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "");
      aiData = JSON.parse(cleanedJson);
    } catch (parseError) {
      return res.status(500).json({
        message: "Gemini returned invalid JSON",
        error: parseError.message,
      });
    }

    const safeSlug =
      (aiData.slug || cleanTitle)
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || `blog-${Date.now()}`;

    return res.status(200).json({
      draft: {
        postTitle: cleanTitle,
        slug: safeSlug,
        category: aiData.category || "Real Estate",
        tags: Array.isArray(aiData.tags) ? aiData.tags : [],
        metaTitle: aiData.metaTitle || cleanTitle.slice(0, 60),
        metaDescription: aiData.metaDescription || cleanTitle.slice(0, 160),
        content: aiData.content || "",
      },
    });
  } catch (error) {
    console.error("Error generating AI blog draft:", error);
    return res.status(500).json({
      message: "Error generating AI blog draft",
      error: error.message,
    });
  }
};

exports.createAIBlogCtrl = async (req, res) => {
  const { postTitle, featuredImageAlt, galleryMeta } = req.body;
  const user = req.id;

  const featuredImageFile =
    req.files && req.files["featuredImage"]
      ? req.files["featuredImage"][0]
      : null;

  const galleryImageFiles =
    req.files && req.files["galleryImages"] ? req.files["galleryImages"] : [];

  try {
    const blogger = await Blogger.findById(user);

    if (!blogger) {
      return res
        .status(403)
        .json({ message: "Access denied. Staff or admin only." });
    }

    if (!postTitle || !featuredImageFile) {
      return res.status(400).json({
        error: "postTitle and featured image are required!",
      });
    }

    const recentBlogs = await Blog.find().sort({ createdAt: -1 });

    const internalLinks = recentBlogs.map((blog) => {
      const cleanSlug = blog.slug.replace(/\s+/g, "-").toLowerCase();

      return `https://dawn-estate.com/blog/${cleanSlug}`;
    });

    const systemPrompt = `
        You are an expert SEO content strategist and luxury real estate editorial writer for Dawn Estate in Marrakech, Morocco.

        Write a high-quality, original, authoritative article based FIRST AND FOREMOST on the exact title provided: "${postTitle}"

        TITLE COVERAGE REQUIREMENT (CRITICAL FOR SEO):
        The article MUST fully and completely address the exact topic stated in the title — not partially, not tangentially. Before writing, identify exactly what the title promises to the reader and make sure the article delivers on that promise from introduction to conclusion.

        BRAND CONTEXT:
        Dawn Estate is a luxury real estate agency in Marrakech, Morocco specializing in villas, riads, residences, and investment properties. Keep educational articles genuinely informative and avoid disguising an ad as an article.

        SEO & STRUCTURE (HTML in "content" field, no <h1>):
        Use <h2> major sections, <h3> subsections, <p> paragraphs, <strong> key concepts, <ul>/<li> lists, and include a helpful FAQ section near the end with 3–5 relevant questions. Minimum 1000 words, prioritizing clarity and value over padding.

        INTERNAL LINKS:
        From the list of existing articles below, select up to 5 topically related links and integrate them naturally if relevant:
        ${internalLinks.join("\n")}

        OUTPUT FORMAT:
        Return ONLY a valid JSON object — no Markdown, no code fences, no extra text. Escape all HTML inside "content".

        {
          "slug": "a-url-friendly-slug",
          "content": "The full HTML formatted content here",
          "metaTitle": "SEO optimized meta title (max 60 chars)",
          "metaDescription": "SEO optimized meta description (max 160 chars)",
          "category": "Suggested Category Based on the Actual Topic",
          "tags": ["relevant-tag-1", "relevant-tag-2", "relevant-tag-3"]
        }
        `;
    // ============================================
    // GEMINI API
    // ============================================

    const apiKey = process.env.GEMINI_API_KEY;
    const configuredModel = process.env.GEMINI_MODEL;
    const candidateModels = Array.from(
      new Set(
        [
          "gemini-3.1-flash-lite",
          "gemini-3.6-flash",
          "gemini-flash-lite-latest",
          "gemini-3.5-flash-lite",
          configuredModel &&
          !["gemini-2.5-flash", "gemini-2.5-flash-lite"].includes(configuredModel)
            ? configuredModel
            : null,
          "gemini-3.5-flash",
        ].filter(Boolean)
      )
    );

    if (!apiKey) {
      return res.status(500).json({
        message: "GEMINI_API_KEY is not configured",
      });
    }

    // Start Cloudinary uploads in parallel with Gemini generation so total time stays ~5s
    const featuredUploadPromise = cloudinaryUploadImage(featuredImageFile, "blogs");
    const galleryUploadPromise =
      galleryImageFiles.length > 0
        ? Promise.all(
            galleryImageFiles.map((file) => cloudinaryUploadImage(file, "blogs"))
          )
        : Promise.resolve([]);

    let response = null;
    let data = null;
    for (const geminiModel of candidateModels) {
      try {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            signal: AbortSignal.timeout(22000),
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: systemPrompt,
                  },
                ],
              },

              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `The title of the post is: "${postTitle}"`,
                    },
                  ],
                },
              ],

              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          }
        );

        data = await response.json();
        if (response.ok) {
          break;
        }
        // Retry with next fallback model if deprecated (404) or overloaded (429/503)
        if (![404, 429, 503].includes(response.status)) {
          break;
        }
      } catch (fetchErr) {
        console.warn(`Gemini model ${geminiModel} timed out or failed:`, fetchErr.message);
        data = { error: { message: fetchErr.message } };
        response = null;
      }
    }

    if (!response || !response.ok) {
      console.error("Gemini API Error:", JSON.stringify(data, null, 2));

      return res.status(response?.status || 502).json({
        message: "Error from Gemini API",
        error: data?.error?.message || "Unknown Gemini API error",
      });
    }

    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      console.error(
        "Unexpected Gemini response:",
        JSON.stringify(data, null, 2)
      );

      return res.status(500).json({
        message: "Gemini returned an empty response",
      });
    }
    let aiData;

    try {
      const cleanedJson = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "");
      aiData = JSON.parse(cleanedJson);
    } catch (parseError) {
      console.error("Gemini returned invalid JSON:", responseText);

      return res.status(500).json({
        message: "Gemini returned invalid JSON",
        error: parseError.message,
      });
    }
    let parsedGalleryMeta = [];

    if (galleryMeta) {
      try {
        parsedGalleryMeta = JSON.parse(galleryMeta);
      } catch (err) {
        console.error("Error parsing galleryMeta:", err);
      }
    }
    const [uploadedImage, galleryResults] = await Promise.all([
      featuredUploadPromise,
      galleryUploadPromise,
    ]);

    const uploadedGallery = galleryResults.map((result, i) => ({
      url: result.secure_url,
      publicId: result.public_id,
      alt: parsedGalleryMeta[i]?.alt || "",
      index: parsedGalleryMeta[i]?.index
        ? Number(parsedGalleryMeta[i].index)
        : null,
    }));

    let finalSlug =
      (aiData.slug || postTitle)
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || `blog-${Date.now()}`;
    const existingSlug = await Blog.exists({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString(36)}`;
    }

    const newBlog = await BlogService.createBlog({
      title: postTitle,
      slug: finalSlug,
      category: aiData.category || "Real Estate",
      tags: Array.isArray(aiData.tags) && aiData.tags.length > 0 ? aiData.tags : ["marrakech", "luxury-real-estate"],
      metaTitle: aiData.metaTitle || postTitle.slice(0, 60),
      metaDescription: aiData.metaDescription || postTitle.slice(0, 160),
      featuredImageAlt: featuredImageAlt,
      user: user,
      image: {
        url: uploadedImage.secure_url,
        publicId: uploadedImage.public_id,
      },
      galleryImages: uploadedGallery,
      content: aiData.content,
    });

    // ============================================
    // SUCCESS
    // ============================================

    return res.status(201).json({
      message: "AI Blog generated and saved successfully for Dawn Estate",
      blog: newBlog,
    });
  } catch (error) {
    console.error("Error creating AI blog:", error);

    return res.status(500).json({
      message: "Error creating AI blog",
      error: error.message || error,
    });
  }
};

exports.getallBlogsCtrl = async (req, res) => {
  try {
    // ✅ ADDED (pagination)
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const blogs = await Blog.find({ accepted: true })
      .sort({ createdAt: -1 })
      .skip(skip) // ✅ ADDED
      .limit(limit) // ✅ ADDED
      .lean();

    if (!blogs || blogs.length === 0) {
      return res.status(200).json([]); // ✅ CHANGED (important for infinite scroll)
    }

    const formattedBlogs = blogs.map((blog) => ({
      _id: blog._id,
      postTitle: blog.title,
      slug: blog.slug,
      category: blog.category,
      publishedAt: blog.publishedAt,
      featuredImageAlt: blog.featuredImageAlt || blog.title,
      image: blog.image,
      createdAt: blog.createdAt,
    }));

    res.status(200).json(formattedBlogs);
  } catch (error) {
    console.error("Error fetching blogs:", error);
    res.status(500).json({ message: "Error fetching blogs", error });
  }
};

exports.updateblogCTRL = async (req, res) => {
  try {
    const { id } = req.params;
    const { slug, metaTitle, metaDescription } = req.body;

    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      {
        slug,
        metaTitle,
        metaDescription,
      },
      { new: true, runValidators: true }
    );

    if (!updatedBlog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    res.status(200).json({ success: true, blog: updatedBlog });
  } catch (error) {
    console.error("Error updating blog SEO:", error);
    res
      .status(500)
      .json({ success: false, message: "Error updating blog", error });
  }
};

exports.getSingleBlogCtrl = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug) {
      return res.status(400).json({ message: "Blog slug is required" });
    }

    const blog = await Blog.findOne({ slug, accepted: true })
      .select(
        "title content slug metaTitle category metaDescription featuredImageAlt publishedAt image galleryImages createdAt"
      )
      .lean();

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    // Format blog object for frontend
    const formattedBlog = {
      _id: blog._id,
      postTitle: blog.title,
      slug: blog.slug,
      category: blog.category,
      metaTitle: blog.metaTitle || blog.title,
      metaDescription: blog.metaDescription || blog.content?.substring(0, 150),
      featuredImageAlt: blog.featuredImageAlt || blog.title,
      image: blog.image,
      publishedAt: blog.publishedAt,
      galleryImages: blog.galleryImages || [],
      content: blog.content || "",
      createdAt: blog.createdAt,
    };

    res.status(200).json(formattedBlog);
  } catch (error) {
    console.error("Error fetching blog:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

exports.getblogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find()
      .sort({ createdAt: -1 })
      .select(
        "title image accepted publishedAt createdAt metaDescription metaTitle slug category"
      )
      .lean();

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error in getblogsCtrl:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.getblogsitemapCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find({ accepted: true })
      .select("slug updatedAt")
      .lean();

    res.status(200).json(blogs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getlastBlogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find({ accepted: true })
      .select("title slug image description")
      .sort({ _id: -1 })
      .limit(3)
      .lean();

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error fetching last blogs:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.getfalseBlogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find({ accepted: false }).exec();

    if (blogs.length === 0) {
      return res.status(404).json({ message: "No blogs found" });
    }

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error retrieving blogs:", error);
    res
      .status(500)
      .json({ message: "Error retrieving blogs", error: error.message });
  }
};

exports.rejectblogCtrl = async (req, res) => {
  try {
    const user = req.id;
    const { id } = req.body;

    if (!id || !user) {
      return res.status(400).json({ message: "ID and user are required." });
    }

    const deletedblog = await Blog.findOneAndDelete({
      _id: id,
    });

    if (!deletedblog) {
      return res
        .status(404)
        .json({ message: "booking not found or not authorized to delete." });
    }

    res
      .status(200)
      .json({ message: "Booking deleted successfully!", deletedblog });
  } catch (error) {
    res.status(500).json({ message: "Error deleting booking", error });
  }
};

exports.acceptblogCtrl = async (req, res) => {
  try {
    const user = req.id;
    const { id } = req.body;

    if (!id || !user) {
      return res.status(400).json({ message: "ID and user are required." });
    }

    const updatedBooking = await Blog.findOneAndUpdate(
      { _id: id },
      { accepted: true, publishedAt: new Date() },
      { new: true }
    );

    if (!updatedBooking) {
      return res
        .status(404)
        .json({ message: "Booking not found or not authorized to accept." });
    }

    res
      .status(200)
      .json({ message: "Booking accepted successfully!", updatedBooking });
  } catch (error) {
    res.status(500).json({ message: "Error accepting booking", error });
  }
};
