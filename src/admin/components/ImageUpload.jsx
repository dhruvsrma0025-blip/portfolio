import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Upload, X } from "lucide-react";
import { api, mediaUrl } from "../../lib/api";

export default function ImageUpload({
  value,
  onChange,
  label = "Image",
  hint = "JPG, PNG, WebP, GIF or AVIF. Maximum 5 MB.",
  aspect = "wide",
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    if (file.size > 5 * 1024 * 1024) {
      setError("That image is larger than 5 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const data = await api.upload(file);
      onChange(data.url);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="adm-upload">
      <div className={`adm-upload-preview is-${aspect}`}>
        {value ? (
          <img
            src={mediaUrl(value)}
            alt={`${label} preview`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="adm-upload-placeholder">
            <ImageIcon aria-hidden="true" size={26} />
            <span>No image</span>
          </span>
        )}
        {value ? (
          <button
            type="button"
            className="adm-upload-remove"
            onClick={() => onChange("")}
            aria-label={`Remove ${label.toLowerCase()}`}
            disabled={disabled || uploading}
          >
            <X size={14} />
          </button>
        ) : null}
      </div>

      <div className="adm-upload-actions">
        <span className="adm-upload-label">{label}</span>
        <div className="adm-upload-buttons">
          <button
            type="button"
            className="adm-btn adm-btn-ghost adm-btn-sm"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
          >
            {uploading ? (
              <Loader2 className="adm-spin" size={14} />
            ) : (
              <Upload size={14} />
            )}
            {uploading ? "Uploading…" : value ? "Replace" : "Upload image"}
          </button>
          {value ? (
            <button
              type="button"
              className="adm-btn adm-btn-ghost adm-btn-sm adm-btn-quiet-danger"
              onClick={() => onChange("")}
              disabled={disabled || uploading}
            >
              Remove
            </button>
          ) : null}
        </div>
        <p className="adm-help">{hint}</p>
        {error ? <p className="adm-error">{error}</p> : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="adm-visually-hidden"
        onChange={handleFile}
        disabled={disabled || uploading}
      />
    </div>
  );
}
