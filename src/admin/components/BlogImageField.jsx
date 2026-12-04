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
      ) : (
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
