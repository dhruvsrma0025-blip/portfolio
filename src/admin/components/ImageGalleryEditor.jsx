import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { api, mediaUrl } from "../../lib/api";

export default function ImageGalleryEditor({
  label = "Gallery images",
  hint = "Shown in the small strip below your projects. Upload up to 8 images.",
  images = [],
  onChange,
  max = 8,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    if (images.length >= max) {
      setError(`You can add up to ${max} images.`);
      return;
    }

    setError("");
    setUploading(true);
    try {
      const remaining = max - images.length;
      const selected = files.slice(0, remaining);
      const uploaded = [];

      for (const file of selected) {
        if (file.size > 5 * 1024 * 1024) {
          setError(`${file.name} is larger than 5 MB.`);
          continue;
        }
        const data = await api.upload(file);
        uploaded.push(data.url);
      }

      if (uploaded.length) {
        onChange([...images, ...uploaded]);
      }
      if (files.length > remaining) {
        setError(`Only the first ${remaining} image(s) were added.`);
      }
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  }

  function removeAt(index) {
    onChange(images.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="adm-gallery-editor">
      <div className="adm-gallery-head">
        <div>
          <span className="adm-gallery-label">{label}</span>
          <p className="adm-help">{hint}</p>
        </div>
        <span className="adm-gallery-count">
          {images.length} / {max}
        </span>
      </div>

      <div className="adm-gallery-grid">
        {images.map((src, index) => (
          <div className="adm-gallery-item" key={`${src}-${index}`}>
            <img
              src={mediaUrl(src)}
              alt={`Gallery image ${index + 1}`}
              loading="lazy"
              decoding="async"
            />
            <button
              type="button"
              className="adm-gallery-remove"
              onClick={() => removeAt(index)}
              aria-label={`Remove gallery image ${index + 1}`}
            >
              <Trash2 size={13} />
            </button>
            <span className="adm-gallery-index">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
        ))}

        {images.length < max ? (
          <button
            type="button"
            className="adm-gallery-add"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="adm-spin" size={20} />
            ) : (
              <ImagePlus size={20} />
            )}
            <span>{uploading ? "Uploading…" : "Add image"}</span>
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
        className="adm-visually-hidden"
        onChange={handleFiles}
        disabled={uploading}
      />
      {error ? <p className="adm-error">{error}</p> : null}
    </div>
  );
}
