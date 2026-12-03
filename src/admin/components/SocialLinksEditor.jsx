import { GripVertical, Plus, Trash2 } from "lucide-react";

export default function SocialLinksEditor({ links = [], onChange }) {
  function update(index, key, value) {
    onChange(
      links.map((link, linkIndex) =>
        linkIndex === index ? { ...link, [key]: value } : link,
      ),
    );
  }

  function remove(index) {
    onChange(links.filter((_, linkIndex) => linkIndex !== index));
  }

  function add() {
    onChange([...links, { platform: "", label: "", url: "" }]);
  }

  return (
    <div className="adm-social-editor">
      {links.length ? (
        <div className="adm-social-head" aria-hidden="true">
          <span />
          <span>Platform</span>
          <span>Label</span>
          <span>URL</span>
          <span />
        </div>
      ) : (
        <p className="adm-social-empty">
          No social links yet. Add LinkedIn, GitHub, Instagram or any other
          profile you want to show on the portfolio.
        </p>
      )}

      {links.map((link, index) => (
        <div className="adm-social-row" key={link.id || `social-${index}`}>
          <span className="adm-social-grip" aria-hidden="true">
            <GripVertical size={15} />
          </span>
          <input
            className="adm-input"
            value={link.platform || ""}
            onChange={(event) => update(index, "platform", event.target.value)}
            placeholder="LinkedIn"
            aria-label={`Social platform ${index + 1}`}
            maxLength={40}
          />
          <input
            className="adm-input"
            value={link.label || ""}
            onChange={(event) => update(index, "label", event.target.value)}
            placeholder="LinkedIn"
            aria-label={`Social label ${index + 1}`}
            maxLength={60}
          />
          <input
            className="adm-input"
            value={link.url || ""}
            onChange={(event) => update(index, "url", event.target.value)}
            placeholder="https://linkedin.com/in/…"
            aria-label={`Social URL ${index + 1}`}
            maxLength={1000}
          />
          <button
            type="button"
            className="adm-btn-icon adm-btn-icon-danger"
            onClick={() => remove(index)}
            aria-label={`Remove ${link.platform || "social link"}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}

      <button
        type="button"
        className="adm-btn adm-btn-ghost adm-btn-sm"
        onClick={add}
      >
        <Plus size={15} />
        Add social link
      </button>
    </div>
  );
}
