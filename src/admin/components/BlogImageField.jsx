import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Upload, X } from "lucide-react";
import { api, mediaUrl } from "../../lib/api";
import { compressImage, BLOG_IMAGE_ACCEPT, BLOG_IMAGE_TYPES, BLOG_IMAGE_MAX_KB, COVER_MAX_WIDTH, COVER_MAX_HEIGHT } from "../../lib/imageCompress";
import { Field } from "./Field";

/**
 * Blog image field (Part 4 image rules).
 * Two options: Upload from computer OR Paste image link (https://).
 * Only JPG / PNG / WEBP. Images are made smaller before uploading; only the
 * link is saved. Pasted links are checked to be really an image + previewed.
 * Broken images fall back to a placeholder. Every image needs alt text.
 */
export default function BlogImageField({
  value,
  onChange,
  alt,
  onAltChange,
  label = "Cover image",
  altLabel = "Image alt text",
  aspect = "wide",
  hint,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [tab, setTab] = useState("upload");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [linkDraft, setLinkDraft] = useState("");
  const [checking, setChecking] = useState(false);
  const [broken, setBroken] = useState(false);
  const [sizeNote, setSizeNote] = useState("");
  // Pixabay search
  const [pixQuery, setPixQuery] = useState("");
  const [pixImages, setPixImages] = useState([]);
  const [pixBusy, setPixBusy] = useState(false);
  const [pixError, setPixError] = useState("");
  const [pixConfigured, setPixConfigured] = useState(true);

  async function searchPixabay() {
    const q = pixQuery.trim();
    if (!q) return;
    setPixBusy(true);
    setPixError("");
    try {
      const data = await api.get(`/admin/blogs/images/search?q=${encodeURIComponent(q)}`);
      setPixConfigured(data?.configured !== false);
      setPixImages(Array.isArray(data?.images) ? data.images : []);
      if (data?.configured === false) setPixError("Pixabay isn't configured on the server (PIXABAY_API_KEY).");
    } catch (err) {
      setPixError(err.message || "Pixabay search failed.");
      setPixImages([]);
    } finally {
      setPixBusy(false);
    }
  }

  function pickPixabay(img) {
    onChange(img.url);
    setBroken(false);
    // Suggest alt text from Pixabay tags; user can edit. Never left blank silently.
    if (typeof onAltChange === "function" && !alt?.trim()) {
      const suggestion = (img.tags || "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8).join(", ");
      onAltChange(suggestion || `Pixabay image${img.user ? ` by ${img.user}` : ""}`);
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setSizeNote("");
    event.target.value = "";

    if (!BLOG_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPG, PNG or WEBP images are allowed.");
      return;
    }

    setUploading(true);
    try {
      // Made smaller automatically before uploading (target under 300 KB).
      const { file: compressed, bytes, originalBytes, width, height } = await compressImage(file, {
        maxWidth: COVER_MAX_WIDTH * 2,
        maxHeight: COVER_MAX_HEIGHT * 2,
        targetBytes: BLOG_IMAGE_MAX_KB * 1024,
      });
      const data = await api.uploadBlogImage(compressed);
      onChange(data.url);
      setBroken(false);
      const kb = Math.round(bytes / 1024);
      const origKb = Math.round(originalBytes / 1024);
      setSizeNote(`${origKb} KB → ${kb} KB${width && height ? `, ${width}×${height}` : ""}. Only the link is saved.`);
    } catch (uploadError) {
      setError(uploadError.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function checkLinkImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ ok: true, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({ ok: false });
      img.src = url;
    });
  }

  async function applyLink() {
    setError("");
    const url = linkDraft.trim();
    if (!url) return;
    // Linked images must start with https:// and open only the image.
    if (!/^https:\/\//i.test(url)) {
      setError("Linked images must start with https://");
      return;
    }
    setChecking(true);
    const result = await checkLinkImage(url);
    setChecking(false);
    if (!result.ok) {
      setError("That link is not a working image (or the site blocks previews). The link must open only the image, not a full web page.");
      return;
    }
    onChange(url);
    setLinkDraft("");
    setBroken(false);
  }

  return (
    <div className="adm-field adm-field-full adm-blog-image-field">
      <span className="adm-label">{label}</span>

      <div className="adm-blog-image-preview" data-aspect={aspect}>
        {value && !broken ? (
          <img src={mediaUrl(value)} alt={alt || label} onError={() => setBroken(true)} />
        ) : (
          <span className="adm-blog-image-placeholder">
            <ImageIcon aria-hidden="true" size={26} />
            <span>{value && broken ? "Image failed to load — placeholder shown" : "No image"}</span>
            {value && broken ? <img src="/img/blog-placeholder.svg" alt="" className="adm-blog-image-fallback" /> : null}
          </span>
        )}
        {value ? (
          <button type="button" className="adm-upload-remove" onClick={() => { onChange(""); setBroken(false); setSizeNote(""); }} aria-label={`Remove ${label.toLowerCase()}`} disabled={disabled}>
            <X size={14} />
          </button>
        ) : null}
      </div>

      <div className="adm-blog-image-tabs" role="tablist" aria-label="Image source">
        <button type="button" role="tab" aria-selected={tab === "upload"} className={`adm-btn adm-btn-ghost adm-btn-sm ${tab === "upload" ? "is-active" : ""}`} onClick={() => setTab("upload")} disabled={disabled}>
          <Upload size={14} /> Upload from computer
        </button>
        <button type="button" role="tab" aria-selected={tab === "link"} className={`adm-btn adm-btn-ghost adm-btn-sm ${tab === "link" ? "is-active" : ""}`} onClick={() => setTab("link")} disabled={disabled}>
          Paste image link
        </button>
        <button type="button" role="tab" aria-selected={tab === "pixabay"} className={`adm-btn adm-btn-ghost adm-btn-sm ${tab === "pixabay" ? "is-active" : ""}`} onClick={() => setTab("pixabay")} disabled={disabled}>
          Search Pixabay
        </button>
      </div>

      {tab === "upload" ? (
        <div className="adm-blog-image-panel">
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => inputRef.current?.click()} disabled={disabled || uploading}>
            {uploading ? <Loader2 className="adm-spin" size={14} /> : <Upload size={14} />}
            {uploading ? "Compressing & uploading…" : value ? "Replace image" : "Choose image"}
          </button>
          <input ref={inputRef} type="file" accept={BLOG_IMAGE_ACCEPT} className="adm-visually-hidden" onChange={handleFile} disabled={disabled || uploading} />
          <p className="adm-help">
            Only JPG, PNG or WEBP. Made smaller automatically before uploading (target under {BLOG_IMAGE_MAX_KB} KB; 5 MB max). Best cover size {COVER_MAX_WIDTH} × {COVER_MAX_HEIGHT}.
          </p>
        </div>
      ) : tab === "link" ? (
        <div className="adm-blog-image-panel">
          <div className="adm-blog-image-link-row">
            <input
              className="adm-input"
              type="url"
              placeholder="https://… (must open only the image)"
              value={linkDraft}
              onChange={(event) => setLinkDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }}
              disabled={disabled || checking}
            />
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={applyLink} disabled={disabled || checking || !linkDraft.trim()}>
              {checking ? <Loader2 className="adm-spin" size={14} /> : null} Check & use
            </button>
          </div>
          <p className="adm-help">
            Link must start with https:// and open only the image, not a full web page (right-click image → “Copy image address”). We check it is really an image and show a preview. The image is not downloaded or stored; only the link is saved. Use your own photos or free sites (Unsplash, Pexels, Pixabay). If the other site removes it, a placeholder is shown.
          </p>
        </div>
      ) : (
        <div className="adm-blog-image-panel">
          <div className="adm-blog-image-link-row">
            <input
              className="adm-input"
              type="text"
              placeholder="Search free Pixabay images… e.g. portfolio, marketing, code"
              value={pixQuery}
              onChange={(event) => setPixQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); searchPixabay(); } }}
              disabled={disabled || pixBusy}
            />
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={searchPixabay} disabled={disabled || pixBusy || !pixQuery.trim()}>
              {pixBusy ? <Loader2 className="adm-spin" size={14} /> : null} Search
            </button>
          </div>
          {!pixConfigured ? <p className="adm-help">Pixabay isn't configured on the server.</p> : null}
          {pixError ? <p className="adm-error">{pixError}</p> : null}
          {pixImages.length ? (
            <div className="adm-pixabay-grid" role="list">
              {pixImages.map((img) => (
                <button
                  type="button"
                  key={img.id}
                  className="adm-pixabay-item"
                  role="listitem"
                  title={img.tags || "Pixabay image"}
                  onClick={() => pickPixabay(img)}
                  disabled={disabled}
                >
                  <img src={img.thumb || img.url} alt={img.tags || "Pixabay image"} loading="lazy" />
                </button>
              ))}
            </div>
          ) : null}
          <p className="adm-help">
            Free images from <a href="https://pixabay.com" target="_blank" rel="noreferrer">Pixabay</a>. Only the image link is saved, nothing is downloaded. Alt text is still required — review the suggestion. Safe-search is on.
          </p>
        </div>
      )}

      {sizeNote ? <p className="adm-help adm-blog-image-size">{sizeNote}</p> : null}
      {error ? <p className="adm-error">{error}</p> : null}

      {typeof onAltChange === "function" ? (
        <Field label={altLabel} htmlFor="blog-image-alt" hint="1 short sentence (5–15 words) describing what is in the image. Required for every image." error={value && !alt?.trim() ? "Alt text is required." : undefined}>
          <input
            id="blog-image-alt"
            className="adm-input"
            value={alt || ""}
            onChange={(event) => onAltChange(event.target.value)}
            maxLength={300}
            placeholder="e.g. Laptop screen showing a dark-theme portfolio homepage"
            disabled={disabled}
          />
        </Field>
      ) : null}

      {hint ? <p className="adm-help">{hint}</p> : null}
    </div>
  );
}
