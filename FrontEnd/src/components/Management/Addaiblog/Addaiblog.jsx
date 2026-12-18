"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useQuill } from "react-quilljs";
import { toast } from "react-toastify";
import Image from "next/image";
import {
  Sparkles,
  ImagePlus,
  Eye,
  Edit3,
  Send,
  RefreshCw,
  Loader2,
  X,
  MessageSquare,
  Hash,
} from "lucide-react";
import "quill/dist/quill.snow.css";
import {
  generateAIBlogDraftAPI,
  createBlogAPI,
} from "@/services/blog.service";
import { translations } from "@/i18n/translations";
import {
  optimizeImageForUpload,
  optimizeImagesForUpload,
} from "@/utils/compressImage";

export default function AddAIBlogCMS() {
  const mode = useSelector((state) => state.theme?.mode) || "dark";
  const language = useSelector((state) => state.lang?.language) || "en";
  const isDark = mode === "dark";
  const isRTL = language === "ar";
  const gold = isDark ? "#B6A17E" : "#927750";

  const t = (key) =>
    translations[language]?.[key] || translations.en?.[key] || key;

  // Step 1: Prompt & Media inputs
  const [postTitle, setPostTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [featuredImageAlt, setFeaturedImageAlt] = useState("");
  const [featuredImage, setFeaturedImage] = useState(null);
  const [featuredImagePreview, setFeaturedImagePreview] = useState(null);
  const [galleryItems, setGalleryItems] = useState([]);

  // Step 2: Generated & Editable Draft
  const [hasDraft, setHasDraft] = useState(false);
  const [viewTab, setViewTab] = useState("edit"); // "edit" | "preview"
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [content, setContent] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const isProgrammaticUpdateRef = useRef(false);

  // Rich Text Editor for modifying generated HTML
  const modules = useMemo(
    () => ({
      toolbar: [
        [{ header: [2, 3, false] }],
        ["bold", "italic", "underline"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link", "blockquote"],
        ["clean"],
      ],
    }),
    []
  );

  const { quill, quillRef } = useQuill({ theme: "snow", modules });

  useEffect(() => {
    if (!quill) return;
    const handleTextChange = () => {
      if (isProgrammaticUpdateRef.current) return;
      setContent(quill.root.innerHTML);
    };
    quill.on("text-change", handleTextChange);
    return () => {
      quill.off("text-change", handleTextChange);
    };
  }, [quill]);

  // Sync generated HTML into Quill whenever a fresh draft loads or returning to Edit tab
  const syncHtmlToQuill = (html) => {
    if (!quill) return;
    isProgrammaticUpdateRef.current = true;
    quill.clipboard.dangerouslyPasteHTML(html || "");
    setTimeout(() => {
      isProgrammaticUpdateRef.current = false;
    }, 50);
  };

  useEffect(() => {
    if (quill && hasDraft && viewTab === "edit") {
      if (quill.root.innerHTML !== content) {
        syncHtmlToQuill(content);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quill, hasDraft, viewTab]);

  /* ================= MEDIA HANDLERS ================= */
  const handleFeaturedImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return toast.error("Only JPEG, PNG, or WEBP allowed!");
    }
    const optimized = await optimizeImageForUpload(file);
    setFeaturedImage(optimized);
    setFeaturedImagePreview(URL.createObjectURL(optimized));
  };

  const handleGalleryChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const validFiles = files.filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type)
    );
    const remaining = Math.max(0, 20 - galleryItems.length);
    const allowed = validFiles.slice(0, remaining);
    const optimizedFiles = await optimizeImagesForUpload(allowed);
    const newItems = optimizedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      alt: "",
    }));
    setGalleryItems((prev) => [...prev, ...newItems]);
  };

  const handleGalleryAltChange = (idx, value) => {
    setGalleryItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], alt: value };
      return updated;
    });
  };

  const removeGalleryImage = (indexToRemove) => {
    setGalleryItems((prev) => {
      URL.revokeObjectURL(prev[indexToRemove].preview);
      return prev.filter((_, i) => i !== indexToRemove);
    });
  };

  /* ================= STEP 1: GENERATE DRAFT ================= */
  const handleGenerateDraft = async (e) => {
    if (e) e.preventDefault();
    if (!postTitle.trim()) {
      return toast.error("Please enter an article title first.");
    }

    setIsGenerating(true);
    try {
      const res = await generateAIBlogDraftAPI({
        postTitle: postTitle.trim(),
        instructions: instructions.trim(),
      });
      const draft = res?.data?.draft;
      if (!draft) {
        throw new Error("Empty draft returned from AI.");
      }

      setPostTitle(draft.postTitle || postTitle.trim());
      setSlug(draft.slug || "");
      setCategory(draft.category || "Real Estate");
      setTagsText(Array.isArray(draft.tags) ? draft.tags.join(", ") : "");
      setMetaTitle(draft.metaTitle || "");
      setMetaDescription(draft.metaDescription || "");
      setContent(draft.content || "");
      setHasDraft(true);
      setViewTab("edit");

      setTimeout(() => {
        syncHtmlToQuill(draft.content || "");
      }, 60);

      toast.success(t("aiBlogDraftReady"));
    } catch (err) {
      const serverMsg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to generate AI draft!";
      toast.error(serverMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  /* ================= STEP 2: PUBLISH EDITED ARTICLE ================= */
  const handlePublish = async () => {
    if (!postTitle.trim()) {
      return toast.error("Article title is required.");
    }
    if (!content.trim() || content === "<p><br></p>") {
      return toast.error("Article content cannot be empty.");
    }
    if (!featuredImage) {
      return toast.error("Please upload a cover image before publishing.");
    }

    setIsPublishing(true);
    try {
      await createBlogAPI({
        postTitle: postTitle.trim(),
        slug: slug.trim(),
        category: category.trim() || "Real Estate",
        tags: tagsText,
        metaTitle: metaTitle.trim() || postTitle.trim().slice(0, 60),
        metaDescription: metaDescription.trim() || postTitle.trim().slice(0, 160),
        featuredImageAlt: featuredImageAlt.trim() || postTitle.trim(),
        content,
        featuredImage,
        galleryItems,
      });

      toast.success(t("aiBlogPublished"));

      // Reset workspace
      setPostTitle("");
      setInstructions("");
      setFeaturedImageAlt("");
      setFeaturedImage(null);
      setFeaturedImagePreview(null);
      setGalleryItems([]);
      setSlug("");
      setCategory("");
      setTagsText("");
      setMetaTitle("");
      setMetaDescription("");
      setContent("");
      setHasDraft(false);
      if (quill) syncHtmlToQuill("");
    } catch (err) {
      const serverMsg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Failed to publish article!";
      toast.error(serverMsg);
    } finally {
      setIsPublishing(false);
    }
  };

  /* ================= DAWN ESTATE LUXURY THEME CLASSES ================= */
  const pageBg = isDark ? "bg-[#080808] text-white" : "bg-[#F5F2EC] text-[#29251F]";
  const cardClass = isDark
    ? "bg-[#101010] border-white/10 text-white"
    : "bg-[#FCFAF6] border-[#E5DED2] text-[#29251F]";
  const borderClass = isDark ? "border-white/10" : "border-[#DED6C9]";
  const mutedClass = isDark ? "text-white/50" : "text-[#746E64]";
  const inputClass = `w-full border px-4 py-3 text-sm outline-none transition-colors focus:border-[var(--brand-gold)] ${
    isDark
      ? "bg-[#151515] border-white/10 text-white placeholder:text-white/25"
      : "bg-[#F5F2EC] border-[#DED6C9] text-[#29251F] placeholder:text-[#A39A8D]"
  }`;

  const parsedTags = tagsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 transition-colors ${pageBg}`}
      style={{ "--brand-gold": gold }}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Studio Header */}
        <div
          className={`flex flex-wrap items-end justify-between gap-6 pb-6 border-b ${borderClass}`}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2.5" style={{ color: gold }}>
              <Sparkles className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.4em] font-semibold">
                Dawn Estate Editorial
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif">{t("aiBlogTitle")}</h1>
            <p className={`text-xs tracking-wider font-light ${mutedClass}`}>
              {t("aiBlogSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerateDraft}
              disabled={isGenerating || isPublishing}
              className={`px-6 py-3.5 border text-[10px] uppercase tracking-[0.3em] font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                hasDraft
                  ? `${borderClass} hover:border-[var(--brand-gold)]`
                  : "text-white border-transparent hover:opacity-90"
              }`}
              style={!hasDraft ? { backgroundColor: gold } : undefined}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("aiBlogGenerating")}
                </>
              ) : hasDraft ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  {t("aiBlogRegenerate")}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t("aiBlogGenerateDraft")}
                </>
              )}
            </button>

            {hasDraft && (
              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing || isGenerating}
                className="px-7 py-3.5 text-white text-[10px] uppercase tracking-[0.35em] font-bold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: gold }}
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t("aiBlogPublishing")}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {t("aiBlogPublish")}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT COLUMN: Prompt + Instructions + Generated Draft Editor/Preview */}
          <div className="lg:col-span-8 space-y-8">
            {/* Step 1 Card: Topic & AI Comments/Instructions */}
            <div className={`border p-6 md:p-8 space-y-6 ${cardClass}`}>
              <div>
                <label
                  className="block text-[10px] uppercase tracking-[0.3em] font-bold mb-2.5"
                  style={{ color: gold }}
                >
                  {t("aiBlogTopicLabel")} *
                </label>
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={t("aiBlogTopicPlaceholder")}
                  className={`w-full bg-transparent border-b pb-3 text-xl md:text-2xl font-serif outline-none focus:border-[var(--brand-gold)] ${borderClass}`}
                />
              </div>

              <div>
                <label
                  className={`flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] font-semibold mb-2.5 ${mutedClass}`}
                >
                  <MessageSquare className="w-3.5 h-3.5" style={{ color: gold }} />
                  {t("aiBlogInstructionsLabel")}
                </label>
                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder={t("aiBlogInstructionsPlaceholder")}
                  className={inputClass}
                />
              </div>

              {!hasDraft && (
                <button
                  type="button"
                  onClick={handleGenerateDraft}
                  disabled={isGenerating}
                  className="w-full py-4 text-white text-[10px] uppercase tracking-[0.35em] font-bold flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: gold }}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t("aiBlogGenerating")}
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {t("aiBlogGenerateDraft")}
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Step 2 Card: Draft Review, Rich Text Editor & Live Preview */}
            {hasDraft && (
              <div className={`border p-6 md:p-8 space-y-6 ${cardClass}`}>
                {/* Edit / Live Preview Tabs */}
                <div className={`grid grid-cols-2 border ${borderClass}`}>
                  <button
                    type="button"
                    onClick={() => setViewTab("edit")}
                    className={`py-3.5 text-[10px] uppercase tracking-[0.3em] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      viewTab === "edit" ? "text-white" : mutedClass
                    }`}
                    style={
                      viewTab === "edit" ? { backgroundColor: gold } : undefined
                    }
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {t("aiBlogEditTab")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewTab("preview")}
                    className={`py-3.5 text-[10px] uppercase tracking-[0.3em] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      viewTab === "preview" ? "text-white" : mutedClass
                    }`}
                    style={
                      viewTab === "preview" ? { backgroundColor: gold } : undefined
                    }
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {t("aiBlogPreviewTab")}
                  </button>
                </div>

                {/* EDIT MODE (keep Quill mounted via CSS hidden so edits never reset) */}
                <div className={viewTab === "edit" ? "space-y-6" : "hidden"}>
                  <div>
                    <label
                      className="block text-[10px] uppercase tracking-[0.3em] font-bold mb-2.5"
                      style={{ color: gold }}
                    >
                      {t("aiBlogContentLabel")}
                    </label>
                    <div
                      className={`border ${borderClass} ${
                        isDark ? "bg-[#151515] text-white" : "bg-white text-[#29251F]"
                      }`}
                    >
                      <div ref={quillRef} style={{ minHeight: 380 }} />
                    </div>
                  </div>

                  {/* SEO & Metadata */}
                  <div className={`pt-6 border-t space-y-4 ${borderClass}`}>
                    <h3
                      className="text-[10px] uppercase tracking-[0.35em] font-bold"
                      style={{ color: gold }}
                    >
                      {t("aiBlogSeoSection")}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-[10px] uppercase tracking-widest mb-1.5 ${mutedClass}`}>
                          Slug
                        </label>
                        <input
                          type="text"
                          value={slug}
                          onChange={(e) => setSlug(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={`block text-[10px] uppercase tracking-widest mb-1.5 ${mutedClass}`}>
                          Category
                        </label>
                        <input
                          type="text"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`block text-[10px] uppercase tracking-widest mb-1.5 ${mutedClass}`}>
                        Tags (comma separated)
                      </label>
                      <input
                        type="text"
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={`block text-[10px] uppercase tracking-widest mb-1.5 ${mutedClass}`}>
                        Meta Title
                      </label>
                      <input
                        type="text"
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={`block text-[10px] uppercase tracking-widest mb-1.5 ${mutedClass}`}>
                        Meta Description
                      </label>
                      <textarea
                        rows={2}
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                {/* LIVE PREVIEW MODE */}
                {viewTab === "preview" && (
                  <div className="space-y-8 py-2">
                    {featuredImagePreview && (
                      <div className={`relative w-full aspect-video border overflow-hidden ${borderClass}`}>
                        <Image
                          fill
                          src={featuredImagePreview}
                          alt={featuredImageAlt || postTitle}
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}

                    <div className="space-y-3">
                      {category && (
                        <span
                          className="inline-block px-3.5 py-1 text-[10px] uppercase tracking-[0.3em] text-white font-semibold"
                          style={{ backgroundColor: gold }}
                        >
                          {category}
                        </span>
                      )}
                      <h2 className="text-3xl md:text-4xl font-serif leading-tight">
                        {postTitle}
                      </h2>
                      {metaDescription && (
                        <p className={`text-sm font-light italic ${mutedClass}`}>
                          {metaDescription}
                        </p>
                      )}
                    </div>

                    <article
                      className={`prose max-w-none leading-relaxed ${
                        isDark ? "prose-invert" : ""
                      }`}
                      dangerouslySetInnerHTML={{ __html: content }}
                    />

                    {parsedTags.length > 0 && (
                      <div className={`flex flex-wrap gap-2 pt-6 border-t ${borderClass}`}>
                        {parsedTags.map((tag, idx) => (
                          <span
                            key={`${tag}-${idx}`}
                            className={`px-3 py-1 border text-[10px] uppercase tracking-widest ${borderClass} ${mutedClass}`}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Publish Bar */}
                <div className={`pt-6 border-t flex flex-wrap items-center justify-end gap-3 ${borderClass}`}>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isPublishing || isGenerating}
                    className="px-8 py-4 text-white text-[10px] uppercase tracking-[0.35em] font-bold flex items-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                    style={{ backgroundColor: gold }}
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t("aiBlogPublishing")}
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        {t("aiBlogPublish")}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Cover Image & Gallery */}
          <div className="lg:col-span-4 space-y-6">
            {/* Cover Image */}
            <div className={`border p-6 space-y-4 ${cardClass}`}>
              <h3
                className="flex items-center gap-2 text-[10px] uppercase tracking-[0.35em] font-bold"
                style={{ color: gold }}
              >
                <ImagePlus className="w-4 h-4" />
                {t("aiBlogCoverLabel")} *
              </h3>

              <label
                className={`flex flex-col items-center justify-center w-full aspect-video border border-dashed cursor-pointer overflow-hidden relative group transition-colors ${borderClass} hover:border-[var(--brand-gold)]`}
              >
                {featuredImagePreview ? (
                  <>
                    <Image
                      fill
                      src={featuredImagePreview}
                      alt="Cover preview"
                      className="object-cover"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] uppercase tracking-[0.3em] font-semibold">
                      Change Cover
                    </div>
                  </>
                ) : (
                  <div className="text-center p-4 space-y-2">
                    <ImagePlus
                      className="w-7 h-7 mx-auto"
                      style={{ color: gold }}
                    />
                    <span className={`block text-[10px] uppercase tracking-[0.25em] ${mutedClass}`}>
                      {t("aiBlogCoverUpload")}
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFeaturedImageChange}
                  className="hidden"
                />
              </label>

              <div className="relative">
                <Hash className={`w-3.5 h-3.5 absolute top-3.5 ${isRTL ? "right-3.5" : "left-3.5"} ${mutedClass}`} />
                <input
                  type="text"
                  value={featuredImageAlt}
                  onChange={(e) => setFeaturedImageAlt(e.target.value)}
                  placeholder="Cover image ALT text (SEO)"
                  className={`${inputClass} ${isRTL ? "pr-9" : "pl-9"}`}
                />
              </div>
            </div>

            {/* Gallery Images */}
            <div className={`border p-6 space-y-4 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <h3
                  className="text-[10px] uppercase tracking-[0.3em] font-bold"
                  style={{ color: gold }}
                >
                  {t("aiBlogGalleryLabel")}
                </h3>
                <span className={`text-[10px] uppercase tracking-widest ${mutedClass}`}>
                  {galleryItems.length} / 20
                </span>
              </div>

              <label
                className={`flex items-center justify-center gap-2 w-full py-3.5 border border-dashed text-[10px] uppercase tracking-[0.25em] cursor-pointer transition-colors ${borderClass} hover:border-[var(--brand-gold)] ${mutedClass}`}
              >
                <ImagePlus className="w-4 h-4" style={{ color: gold }} />
                Add Gallery Photos
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleGalleryChange}
                  className="hidden"
                />
              </label>

              {galleryItems.length > 0 && (
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {galleryItems.map((item, idx) => (
                    <div
                      key={`${item.preview}-${idx}`}
                      className={`flex items-center gap-3 p-2 border ${borderClass}`}
                    >
                      <div className="relative w-14 h-14 shrink-0 overflow-hidden">
                        <Image
                          fill
                          src={item.preview}
                          alt={`Gallery ${idx + 1}`}
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <input
                        type="text"
                        value={item.alt}
                        onChange={(e) => handleGalleryAltChange(idx, e.target.value)}
                        placeholder="Photo ALT text"
                        className={`flex-1 min-w-0 border px-2.5 py-2 text-xs outline-none ${borderClass} ${
                          isDark ? "bg-[#151515] text-white" : "bg-[#F5F2EC] text-[#29251F]"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(idx)}
                        className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                        aria-label="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
