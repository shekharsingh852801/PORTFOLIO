"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MAX_ACHIEVEMENT_CATEGORIES,
  MAX_ACHIEVEMENT_ITEMS,
  MAX_CONTENT_IMAGE_DATA_URL_LENGTH,
  MAX_ABOUT_PHOTO_DATA_URL_LENGTH,
} from "../../lib/content/site-content-schema.mjs";

const MAX_CONTENT_IMAGE_FILE_SIZE = 12 * 1024 * 1024;
const MAX_PROJECT_IMAGE_FILE_SIZE = 20 * 1024 * 1024;
const MAX_CONTENT_IMAGE_DIMENSION = 1280;
const MAX_ABOUT_PHOTO_FILE_SIZE = 5 * 1024 * 1024;

async function encodeContentImage(
  file,
  maxFileSize = MAX_CONTENT_IMAGE_FILE_SIZE,
  maxDataUrlLength = MAX_ABOUT_PHOTO_DATA_URL_LENGTH,
) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > maxFileSize) {
    throw new Error(`Choose an image smaller than ${maxFileSize / (1024 * 1024)} MB.`);
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be opened. Try a PNG, JPEG, WebP, or GIF file.");
  }

  try {
    if (bitmap.width * bitmap.height > 20_000_000) {
      throw new Error("Choose an image with dimensions below 20 megapixels.");
    }

    const canvas = document.createElement("canvas");
    let scale = Math.min(1, MAX_CONTENT_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    for (let resize = 0; resize < 6; resize++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable in this browser.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (let quality = 0.82; quality >= 0.5; quality -= 0.1) {
        const dataUrl = canvas.toDataURL("image/webp", quality);
        if (dataUrl.length <= MAX_CONTENT_IMAGE_DATA_URL_LENGTH) return dataUrl;
      }
      scale *= 0.8;
    }
    throw new Error("This image could not be compressed enough. Choose a smaller image.");
  } finally {
    bitmap.close();
  }
}

async function encodeAboutPhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > MAX_ABOUT_PHOTO_FILE_SIZE) throw new Error("Choose a photo smaller than 5 MB.");

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This photo could not be opened. Try a PNG, JPEG, or WebP image.");
  }

  try {
    if (bitmap.width * bitmap.height > 20_000_000) {
      throw new Error("Choose a photo with dimensions below 20 megapixels.");
    }

    const canvas = document.createElement("canvas");
    let scale = Math.min(1, MAX_CONTENT_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    for (let resize = 0; resize < 7; resize++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo processing is unavailable in this browser.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (let quality = 0.82; quality >= 0.42; quality -= 0.1) {
        const dataUrl = canvas.toDataURL("image/webp", quality);
        if (dataUrl.length <= MAX_ABOUT_PHOTO_DATA_URL_LENGTH) return dataUrl;
      }
      scale *= 0.8;
    }
    throw new Error("This photo could not be compressed enough. Choose another image.");
  } finally {
    bitmap.close();
  }
}

function Field({ label, value, onChange, maxLength, type = "text", placeholder = "" }) {
  return (
    <label className="admin-field">
      <span className="eyebrow muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={event => onChange(event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, maxLength, rows = 4, placeholder = "" }) {
  return (
    <label className="admin-field">
      <span className="eyebrow muted">{label}</span>
      <textarea
        value={value}
        onChange={event => onChange(event.target.value)}
        maxLength={maxLength}
        rows={rows}
        placeholder={placeholder}
      />
    </label>
  );
}

function AchievementListEditor({
  heading,
  addLabel,
  summaryField,
  items,
  fields,
  onAdd,
  onChange,
  onMove,
  onRemove,
}) {
  const [expandedIndex, setExpandedIndex] = useState(items.length ? 0 : null);

  function addItem() {
    setExpandedIndex(items.length);
    onAdd();
  }

  function removeItem(index) {
    setExpandedIndex(current => current === index ? null : current > index ? current - 1 : current);
    onRemove(index);
  }

  function moveItem(index, direction) {
    const destination = index + direction;
    setExpandedIndex(current => current === index
      ? destination
      : current === destination
        ? index
        : current);
    onMove(index, direction);
  }

  return (
    <section className="admin-panel admin-achievement-group">
      <div className="admin-panel-heading">
        <div>
          <p className="eyebrow muted">{String(items.length).padStart(2, "0")} {items.length === 1 ? "entry" : "entries"}</p>
          <h2>{heading}</h2>
        </div>
        <button className="admin-button" type="button" disabled={items.length >= MAX_ACHIEVEMENT_ITEMS} onClick={addItem}>
          + {addLabel}
        </button>
      </div>
      {items.length === 0 && (
        <p className="admin-empty admin-achievement-empty">
          Nothing here yet. Add an entry when you have something to share.
        </p>
      )}
      {items.map((item, index) => (
        <article className="admin-achievement-item" key={`${heading}-${index}`}>
          <details
            open={expandedIndex === index}
            onToggle={event => {
              if (event.currentTarget.open) setExpandedIndex(index);
              else setExpandedIndex(current => current === index ? null : current);
            }}
          >
            <summary>
              <span className="admin-achievement-item-title">
                {item[summaryField] || `New ${addLabel.toLowerCase()}`}
              </span>
              <span className="admin-achievement-item-meta">
                {item.year || "Add a year"} · {expandedIndex === index ? "Hide details" : "Edit"}
              </span>
            </summary>
            <div className="admin-achievement-item-body">
              <div className="admin-fields-grid">
                {fields.map(field => field.rows
                  ? <TextArea
                      key={field.name}
                      label={field.label}
                      value={item[field.name]}
                      maxLength={field.maxLength}
                      rows={field.rows}
                      placeholder={field.placeholder}
                      onChange={value => onChange(index, field.name, value)}
                    />
                  : <Field
                      key={field.name}
                      label={field.label}
                      value={item[field.name]}
                      maxLength={field.maxLength}
                      placeholder={field.placeholder}
                      onChange={value => onChange(index, field.name, value)}
                    />)}
              </div>
              <div className="admin-item-actions">
                <button
                  className="admin-text-button"
                  type="button"
                  disabled={index === 0}
                  aria-label={`Move ${heading} ${index + 1} up`}
                  onClick={() => moveItem(index, -1)}
                >
                  Move up
                </button>
                <button
                  className="admin-text-button"
                  type="button"
                  disabled={index === items.length - 1}
                  aria-label={`Move ${heading} ${index + 1} down`}
                  onClick={() => moveItem(index, 1)}
                >
                  Move down
                </button>
                <button className="admin-text-button danger" type="button" onClick={() => removeItem(index)}>
                  Remove entry
                </button>
              </div>
            </div>
          </details>
        </article>
      ))}
    </section>
  );
}

export default function AdminDashboard() {
  const [content, setContent] = useState(null);
  const [skillsDraft, setSkillsDraft] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [activeTab, setActiveTab] = useState("content");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [contentResponse, submissionResponse] = await Promise.all([
        fetch("/api/admin/content", { cache: "no-store" }),
        fetch("/api/admin/submissions", { cache: "no-store" }),
      ]);
      const [contentResult, submissionResult] = await Promise.all([
        contentResponse.json(),
        submissionResponse.json(),
      ]);
      if (contentResponse.status === 401 || submissionResponse.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!contentResponse.ok) throw new Error(contentResult.error || "Unable to load site content.");
      if (!submissionResponse.ok) throw new Error(submissionResult.error || "Unable to load messages.");
      setContent(contentResult.content);
      setSkillsDraft(contentResult.content.about.skills.join(", "));
      setUpdatedAt(contentResult.updatedAt);
      setSubmissions(submissionResult.submissions);
    } catch (loadError) {
      setError(loadError.message || "Unable to load admin data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function update(path, value) {
    setContent(current => {
      const next = structuredClone(current);
      let target = next;
      for (const key of path.slice(0, -1)) target = target[key];
      target[path.at(-1)] = value;
      return next;
    });
    setStatus("");
  }

  function updateProject(index, field, value) {
    const projects = content.work.projects.map((project, projectIndex) =>
      projectIndex === index ? { ...project, [field]: value } : project,
    );
    update(["work", "projects"], projects);
  }

  async function uploadContentImage(
    event,
    onUpload,
    maxFileSize = MAX_CONTENT_IMAGE_FILE_SIZE,
    maxDataUrlLength = MAX_ABOUT_PHOTO_DATA_URL_LENGTH,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    try {
      const image = await encodeContentImage(file, maxFileSize, maxDataUrlLength);
      onUpload(image);
    } catch (uploadError) {
      setError(uploadError.message || "Unable to process this project image.");
    } finally {
      input.value = "";
    }
  }

  async function uploadAboutPhoto(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    try {
      const photo = await encodeAboutPhoto(file);
      update(["about", "photo"], photo);
      update(["about", "photoPosition"], { x: 50, y: 50 });
    } catch (uploadError) {
      setError(uploadError.message || "Unable to process this photo.");
    } finally {
      input.value = "";
    }
  }

  function updateHeroRole(index, field, value) {
    const roles = content.hero.roles.map((role, roleIndex) =>
      roleIndex === index ? { ...role, [field]: value } : role,
    );
    update(["hero", "roles"], roles);
  }

  function updateAchievementItem(collection, index, field, value) {
    const items = content.achievements[collection].map((item, itemIndex) =>
      itemIndex === index ? { ...item, [field]: value } : item,
    );
    update(["achievements", collection], items);
  }

  function addAchievementItem(collection, item) {
    update(["achievements", collection], [...content.achievements[collection], item]);
  }

  function removeAchievementItem(collection, index) {
    update(
      ["achievements", collection],
      content.achievements[collection].filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function moveAchievementItem(collection, index, direction) {
    const items = [...content.achievements[collection]];
    const destination = index + direction;
    if (destination < 0 || destination >= items.length) return;
    [items[index], items[destination]] = [items[destination], items[index]];
    update(["achievements", collection], items);
  }

  async function saveContent(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setStatus("");
    try {
      const contentToSave = {
        ...content,
        about: {
          ...content.about,
          skills: skillsDraft.split(",").map(skill => skill.trim()).filter(Boolean),
        },
      };
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contentToSave),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Unable to save site content.");
      setContent(result.content);
      setSkillsDraft(result.content.about.skills.join(", "));
      setUpdatedAt(result.updatedAt);
      setStatus("Changes saved. The public site now shows this content.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save site content.");
    } finally {
      setIsSaving(false);
    }
  }

  async function updateSubmission(id, isRead) {
    setError("");
    try {
      const response = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isRead }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Unable to update message.");
      setSubmissions(current => current.map(item => item.id === id ? { ...item, is_read: isRead } : item));
    } catch (updateError) {
      setError(updateError.message || "Unable to update message.");
    }
  }

  async function deleteSubmission(id) {
    if (!window.confirm("Delete this contact message permanently?")) return;
    setError("");
    try {
      const response = await fetch("/api/admin/submissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Unable to delete message.");
      setSubmissions(current => current.filter(item => item.id !== id));
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete message.");
    }
  }

  async function logout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    window.location.assign("/admin/login");
  }

  const aboutPhotoPosition = content?.about.photoPosition ?? { x: 50, y: 50 };

  if (isLoading) {
    return <main className="admin-shell"><p className="eyebrow muted">Loading admin…</p></main>;
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="admin-back-link eyebrow" href="/">← View portfolio</a>
        <div>
          <p className="eyebrow muted">Portfolio CMS</p>
          <h1 className="display">Admin Studio</h1>
        </div>
        <button className="admin-button" type="button" onClick={logout}>Sign out</button>
      </header>

      <nav className="admin-tabs" aria-label="Admin sections">
        <button className={activeTab === "content" ? "active" : ""} onClick={() => setActiveTab("content")} type="button">
          Site content
        </button>
        <button className={activeTab === "achievements" ? "active" : ""} onClick={() => setActiveTab("achievements")} type="button">
          Achievements
        </button>
        <button className={activeTab === "messages" ? "active" : ""} onClick={() => setActiveTab("messages")} type="button">
          Messages <span>{submissions.filter(item => !item.is_read).length}</span>
        </button>
      </nav>

      {error && <p className="admin-notice error" role="alert">{error}</p>}

      {activeTab === "content" && content && (
        <form className="admin-editor" onSubmit={saveContent}>
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="eyebrow muted">01 · Identity</p><h2>Site & SEO</h2></div>
            </div>
            <div className="admin-fields-grid">
              <Field label="Name shown in header" value={content.brandName} maxLength={80}
                onChange={value => update(["brandName"], value)} />
              <Field label="Browser / search title" value={content.metaTitle} maxLength={120}
                onChange={value => update(["metaTitle"], value)} />
            </div>
            <TextArea label="Search description" value={content.metaDescription} maxLength={240} rows={2}
              onChange={value => update(["metaDescription"], value)} />
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><p className="eyebrow muted">02 · First impression</p><h2>Hero & introduction</h2></div></div>
            <div className="admin-panel-heading">
              <p className="eyebrow muted">Rotating headline pairs</p>
              <button
                className="admin-button"
                type="button"
                disabled={content.hero.roles.length >= 10}
                onClick={() => update(["hero", "roles"], [...content.hero.roles, { first: "", second: "" }])}
              >
                Add headline
              </button>
            </div>
            {content.hero.roles.map((role, index) => (
              <article className="admin-project" key={`hero-role-${index}`}>
                <div className="admin-panel-heading">
                  <h3>Headline {String(index + 1).padStart(2, "0")}</h3>
                  <button
                    className="admin-text-button"
                    type="button"
                    disabled={content.hero.roles.length <= 1}
                    onClick={() => update(["hero", "roles"], content.hero.roles.filter((_, roleIndex) => roleIndex !== index))}
                  >
                    Remove
                  </button>
                </div>
                <div className="admin-fields-grid">
                  <Field label="Line one" value={role.first} maxLength={40}
                    onChange={value => updateHeroRole(index, "first", value)} />
                  <Field label="Line two" value={role.second} maxLength={40}
                    onChange={value => updateHeroRole(index, "second", value)} />
                </div>
              </article>
            ))}
            <TextArea label="Hero subheading (new line creates a line break)" value={content.hero.tagline} maxLength={180} rows={2}
              onChange={value => update(["hero", "tagline"], value)} />
            <Field label="Scroll link text" value={content.hero.scrollLabel} maxLength={80}
              onChange={value => update(["hero", "scrollLabel"], value)} />
            <TextArea label="Introduction paragraph" value={content.intro.text} maxLength={1200}
              onChange={value => update(["intro", "text"], value)} />
            <Field label="Introduction section label" value={content.intro.label} maxLength={80}
              onChange={value => update(["intro", "label"], value)} />
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="eyebrow muted">03 · Work</p><h2>Projects</h2></div>
              <button
                className="admin-button"
                type="button"
                disabled={content.work.projects.length >= 10}
                onClick={() => update(["work", "projects"], [...content.work.projects, { title: "", meta: "", desc: "", href: "#contact", image: "" }])}
              >
                Add project
              </button>
            </div>
            <div className="admin-fields-grid">
              <Field label="Section heading" value={content.work.heading} maxLength={60}
                onChange={value => update(["work", "heading"], value)} />
              <Field label="Section label" value={content.work.sectionLabel} maxLength={80}
                onChange={value => update(["work", "sectionLabel"], value)} />
            </div>
            {content.work.projects.map((project, index) => (
              <article className="admin-project" key={`project-${index}`}>
                <div className="admin-panel-heading">
                  <h3>Project {String(index + 1).padStart(2, "0")}</h3>
                  <button
                    className="admin-text-button"
                    type="button"
                    disabled={content.work.projects.length <= 1}
                    onClick={() => update(["work", "projects"], content.work.projects.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    Remove
                  </button>
                </div>
                <div className="admin-fields-grid">
                  <Field label="Title" value={project.title} maxLength={100}
                    onChange={value => updateProject(index, "title", value)} />
                  <Field label="Category / meta" value={project.meta} maxLength={120}
                    onChange={value => updateProject(index, "meta", value)} />
                  <Field label="Project link (URL or #section)" value={project.href} maxLength={2048}
                    onChange={value => updateProject(index, "href", value)} />
                </div>
                <div className="admin-image-field">
                  <label className="admin-field">
                    <span className="eyebrow muted">Project thumbnail (local image)</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={event => uploadContentImage(
                        event,
                        image => updateProject(index, "image", image),
                        MAX_PROJECT_IMAGE_FILE_SIZE,
                        MAX_CONTENT_IMAGE_DATA_URL_LENGTH,
                      )} />
                  </label>
                  {project.image && (
                    <div className="admin-image-preview">
                      <img src={project.image} alt={`${project.title || "Project"} thumbnail preview`} />
                      <button className="admin-text-button" type="button" onClick={() => updateProject(index, "image", "")}>
                        Remove image
                      </button>
                    </div>
                  )}
                  <p className="eyebrow muted">Images are compressed to fit under 10 MB and stored with site content.</p>
                </div>
                <TextArea label="Description (wrap words in ** to highlight)" value={project.desc} maxLength={1200}
                  onChange={value => updateProject(index, "desc", value)} rows={3} />
              </article>
            ))}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><p className="eyebrow muted">04 · About</p><h2>Profile & skills</h2></div></div>
            <div className="admin-about-photo">
              <div className="admin-panel-heading">
                <div>
                  <p className="eyebrow muted">Profile photo</p>
                  <h3>Choose and frame your photo</h3>
                </div>
                {content.about.photo && (
                  <button
                    className="admin-text-button danger"
                    type="button"
                    onClick={() => {
                      update(["about", "photo"], "");
                      update(["about", "photoPosition"], { x: 50, y: 50 });
                    }}
                  >
                    Remove photo
                  </button>
                )}
              </div>
              <label className="admin-field">
                <span className="eyebrow muted">Upload image · max 5 MB</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadAboutPhoto} />
              </label>
              <p className="eyebrow muted">
                Portrait and landscape photos are both supported. Adjust the crop below to choose what appears in the 4:5 frame.
              </p>
              {content.about.photo && (
                <div className="admin-about-photo-editor">
                  <div className="admin-about-photo-preview">
                    <img
                      src={content.about.photo}
                      alt="About profile photo crop preview"
                      style={{
                        objectPosition: `${aboutPhotoPosition.x}% ${aboutPhotoPosition.y}%`,
                      }}
                    />
                    <span className="admin-about-photo-frame" aria-hidden="true" />
                  </div>
                  <div className="admin-about-photo-controls">
                    <label className="admin-field">
                      <span className="eyebrow muted">
                        Horizontal framing <output>{aboutPhotoPosition.x}%</output>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={aboutPhotoPosition.x}
                        onChange={event => update(
                          ["about", "photoPosition"],
                          { ...aboutPhotoPosition, x: Number(event.target.value) },
                        )}
                        aria-label="Horizontal photo framing"
                      />
                    </label>
                    <label className="admin-field">
                      <span className="eyebrow muted">
                        Vertical framing <output>{aboutPhotoPosition.y}%</output>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={aboutPhotoPosition.y}
                        onChange={event => update(
                          ["about", "photoPosition"],
                          { ...aboutPhotoPosition, y: Number(event.target.value) },
                        )}
                        aria-label="Vertical photo framing"
                      />
                    </label>
                    <button
                      className="admin-text-button"
                      type="button"
                      onClick={() => update(["about", "photoPosition"], { x: 50, y: 50 })}
                    >
                      Reset framing
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="admin-fields-grid">
              <Field label="About title line one" value={content.about.titleFirst} maxLength={50}
                onChange={value => update(["about", "titleFirst"], value)} />
              <Field label="About title line two" value={content.about.titleSecond} maxLength={50}
                onChange={value => update(["about", "titleSecond"], value)} />
              <Field label="Portrait tag" value={content.about.portraitTag} maxLength={80}
                onChange={value => update(["about", "portraitTag"], value)} />
              <Field label="About section caption" value={content.about.portraitCaption} maxLength={140}
                onChange={value => update(["about", "portraitCaption"], value)} />
            </div>
            <div className="admin-image-field">
              <label className="admin-field">
                <span className="eyebrow muted">Profile photo (local image)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={event => uploadContentImage(event, image => update(["about", "photo"], image))} />
              </label>
              {content.about.photo && (
                <div className="admin-image-preview">
                  <img src={content.about.photo} alt={`${content.brandName} profile photo preview`} />
                  <button className="admin-text-button" type="button" onClick={() => update(["about", "photo"], "")}>
                    Remove photo
                  </button>
                </div>
              )}
              <p className="eyebrow muted">Photo is compressed to fit under 280 KB and stored with site content.</p>
            </div>
            <TextArea label="About paragraph one" value={content.about.paragraphs[0]} maxLength={1200}
              onChange={value => update(["about", "paragraphs"], [value, content.about.paragraphs[1]])} />
            <TextArea label="About paragraph two" value={content.about.paragraphs[1]} maxLength={1200}
              onChange={value => update(["about", "paragraphs"], [content.about.paragraphs[0], value])} />
            <TextArea label="Short profile summary" value={content.about.summary} maxLength={240} rows={2}
              onChange={value => update(["about", "summary"], value)} />
            <Field label="Skills (comma-separated, max 12)" value={skillsDraft} maxLength={500}
              onChange={setSkillsDraft} />
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><p className="eyebrow muted">05 · Get in touch</p><h2>Contact & footer</h2></div></div>
            <div className="admin-fields-grid">
              <Field label="Contact headline line one" value={content.contact.titleFirst} maxLength={50}
                onChange={value => update(["contact", "titleFirst"], value)} />
              <Field label="Contact headline line two" value={content.contact.titleSecond} maxLength={50}
                onChange={value => update(["contact", "titleSecond"], value)} />
              <Field label="Public email" value={content.contact.email} maxLength={254} type="email"
                onChange={value => update(["contact", "email"], value)} />
              <Field label="LinkedIn URL (optional)" value={content.contact.linkedinUrl} maxLength={2048} type="url"
                onChange={value => update(["contact", "linkedinUrl"], value)} />
              <Field label="GitHub URL (optional)" value={content.contact.githubUrl} maxLength={2048} type="url"
                onChange={value => update(["contact", "githubUrl"], value)} />
              <Field label="Footer tagline" value={content.footer.tagline} maxLength={100}
                onChange={value => update(["footer", "tagline"], value)} />
            </div>
            <Field label="Footer button text" value={content.footer.buttonText} maxLength={100}
              onChange={value => update(["footer", "buttonText"], value)} />
          </section>

          <footer className="admin-save-bar">
            <p className="eyebrow muted">{updatedAt ? `Last saved ${new Date(updatedAt).toLocaleString()}` : "Not saved yet"}</p>
            {status && <p className="admin-notice success" role="status">{status}</p>}
            <button className="admin-button primary" type="submit" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save all changes"}
            </button>
          </footer>
        </form>
      )}

      {activeTab === "achievements" && content && (
        <form className="admin-editor" onSubmit={saveContent}>
          <section className="admin-panel admin-achievement-intro">
            <div>
              <p className="eyebrow muted">Manage your milestones</p>
              <h2>Add the things you’re proud of.</h2>
              <p>Pick a section, add an entry, then save. Your first award appears as the featured story.</p>
            </div>
            <a className="admin-button" href="/#achievements" target="_blank" rel="noreferrer">
              Preview public page ↗
            </a>
          </section>

          <details className="admin-advanced-settings">
            <summary>
              <span>
                <span className="eyebrow muted">Optional</span>
                <strong>Page wording & display settings</strong>
              </span>
              <span className="admin-advanced-toggle">Customize page text</span>
            </summary>
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="eyebrow muted">Page introduction</p><h2>Achievements hero</h2></div>
            </div>
            <div className="admin-fields-grid">
              <Field label="Hero eyebrow label" value={content.achievements.copy.heroLabel} maxLength={80}
                onChange={value => update(["achievements", "copy", "heroLabel"], value)} />
              <Field label="Hero footnote" value={content.achievements.copy.heroFootnote} maxLength={120}
                onChange={value => update(["achievements", "copy", "heroFootnote"], value)} />
              <Field label="Title line one" value={content.achievements.copy.heroTitleFirst} maxLength={60}
                onChange={value => update(["achievements", "copy", "heroTitleFirst"], value)} />
              <Field label="Title line two" value={content.achievements.copy.heroTitleSecond} maxLength={60}
                onChange={value => update(["achievements", "copy", "heroTitleSecond"], value)} />
              <Field label="Explore link text" value={content.achievements.copy.heroExplore} maxLength={80}
                onChange={value => update(["achievements", "copy", "heroExplore"], value)} />
            </div>
            <TextArea label="Hero description" value={content.achievements.copy.heroDescription} maxLength={400} rows={3}
              onChange={value => update(["achievements", "copy", "heroDescription"], value)} />
            <div className="admin-project">
              <div className="admin-panel-heading">
                <h3>Hero category tags</h3>
                <button
                  className="admin-button"
                  type="button"
                  disabled={content.achievements.heroCategories.length >= MAX_ACHIEVEMENT_CATEGORIES}
                  onClick={() => update(
                    ["achievements", "heroCategories"],
                    [...content.achievements.heroCategories, ""],
                  )}
                >
                  Add tag
                </button>
              </div>
              {content.achievements.heroCategories.map((category, index) => (
                <div className="admin-fields-grid" key={`achievement-category-${index}`}>
                  <Field label={`Tag ${index + 1}`} value={category} maxLength={60}
                    onChange={value => update(
                      ["achievements", "heroCategories"],
                      content.achievements.heroCategories.map((item, itemIndex) => itemIndex === index ? value : item),
                    )} />
                  <button
                    className="admin-text-button danger"
                    type="button"
                    onClick={() => update(
                      ["achievements", "heroCategories"],
                      content.achievements.heroCategories.filter((_, itemIndex) => itemIndex !== index),
                    )}
                  >
                    Remove tag
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><p className="eyebrow muted">Section labels</p><h2>Page copy</h2></div>
            </div>
            <div className="admin-fields-grid">
              {[
                ["awardsLabel", "Awards section heading"],
                ["timelineLabel", "Milestones section heading"],
                ["certificationsLabel", "Certifications section heading"],
                ["academicsLabel", "Academic & community section heading"],
                ["credentialLinkLabel", "Credential link text"],
                ["featuredAwardLinkLabel", "Featured award link text"],
                ["awardLinkLabel", "Other award link text"],
                ["academicCategoryLabel", "Academic category label"],
                ["leadershipCategoryLabel", "Leadership category label"],
                ["recognitionFallback", "Default award category"],
              ].map(([field, label]) => (
                <Field
                  key={field}
                  label={label}
                  value={content.achievements.copy[field]}
                  maxLength={80}
                  onChange={value => update(["achievements", "copy", field], value)}
                />
              ))}
            </div>
            <TextArea label="Empty awards message" value={content.achievements.copy.emptyAwardsMessage} maxLength={300} rows={2}
              onChange={value => update(["achievements", "copy", "emptyAwardsMessage"], value)} />
          </section>
          </details>

          <AchievementListEditor
            heading="Awards & recognition"
            addLabel="Add award"
            summaryField="title"
            items={content.achievements.awards}
            fields={[
              { name: "title", label: "What did you achieve?", maxLength: 120, placeholder: "e.g. First place — Campus Hackathon" },
              { name: "event", label: "Where did it happen?", maxLength: 120, placeholder: "e.g. ABC University Hackathon" },
              { name: "recognition", label: "Result / recognition", maxLength: 100, placeholder: "e.g. 1st place, finalist, selected" },
              { name: "year", label: "Year", maxLength: 20, placeholder: "e.g. 2026" },
              { name: "category", label: "Type", maxLength: 80, placeholder: "e.g. Hackathon, Competition" },
              { name: "detail", label: "A few details", maxLength: 1200, rows: 3, placeholder: "What you built, contributed, or learned." },
              { name: "href", label: "Link (optional)", maxLength: 2048, placeholder: "https://..." },
            ]}
            onAdd={() => addAchievementItem("awards", {
              category: "", event: "", recognition: "", year: "", title: "", detail: "", href: "",
            })}
            onChange={(index, field, value) => updateAchievementItem("awards", index, field, value)}
            onMove={(index, direction) => moveAchievementItem("awards", index, direction)}
            onRemove={index => removeAchievementItem("awards", index)}
          />
          <AchievementListEditor
            heading="Milestones"
            addLabel="Add milestone"
            summaryField="title"
            items={content.achievements.timeline}
            fields={[
              { name: "title", label: "What happened?", maxLength: 120, placeholder: "e.g. Launched my first project" },
              { name: "year", label: "Year", maxLength: 20, placeholder: "e.g. 2026" },
              { name: "detail", label: "A few details", maxLength: 600, rows: 3, placeholder: "Why this milestone mattered." },
            ]}
            onAdd={() => addAchievementItem("timeline", { year: "", title: "", detail: "" })}
            onChange={(index, field, value) => updateAchievementItem("timeline", index, field, value)}
            onMove={(index, direction) => moveAchievementItem("timeline", index, direction)}
            onRemove={index => removeAchievementItem("timeline", index)}
          />
          <AchievementListEditor
            heading="Certifications & courses"
            addLabel="Add course"
            summaryField="title"
            items={content.achievements.certifications}
            fields={[
              { name: "title", label: "Course / certificate name", maxLength: 120, placeholder: "e.g. Data Analytics Professional" },
              { name: "issuer", label: "Who issued it?", maxLength: 120, placeholder: "e.g. Google, Coursera" },
              { name: "year", label: "Year", maxLength: 20, placeholder: "e.g. 2026" },
              { name: "href", label: "Credential link (optional)", maxLength: 2048, placeholder: "https://..." },
            ]}
            onAdd={() => addAchievementItem("certifications", { title: "", issuer: "", year: "", href: "" })}
            onChange={(index, field, value) => updateAchievementItem("certifications", index, field, value)}
            onMove={(index, direction) => moveAchievementItem("certifications", index, direction)}
            onRemove={index => removeAchievementItem("certifications", index)}
          />
          <AchievementListEditor
            heading="Academic milestones"
            addLabel="Add milestone"
            summaryField="title"
            items={content.achievements.academics}
            fields={[
              { name: "title", label: "What did you achieve?", maxLength: 120, placeholder: "e.g. Dean’s list" },
              { name: "organization", label: "School / organization", maxLength: 120, placeholder: "e.g. ABC University" },
              { name: "year", label: "Year", maxLength: 20, placeholder: "e.g. 2026" },
              { name: "detail", label: "A few details (optional)", maxLength: 600, rows: 3 },
            ]}
            onAdd={() => addAchievementItem("academics", { title: "", organization: "", year: "", detail: "" })}
            onChange={(index, field, value) => updateAchievementItem("academics", index, field, value)}
            onMove={(index, direction) => moveAchievementItem("academics", index, direction)}
            onRemove={index => removeAchievementItem("academics", index)}
          />
          <AchievementListEditor
            heading="Leadership & community"
            addLabel="Add role"
            summaryField="title"
            items={content.achievements.leadership}
            fields={[
              { name: "title", label: "Your role", maxLength: 120, placeholder: "e.g. Club coordinator" },
              { name: "organization", label: "Group / organization", maxLength: 120, placeholder: "e.g. Developer Club" },
              { name: "year", label: "Year", maxLength: 20, placeholder: "e.g. 2026" },
              { name: "detail", label: "What did you do? (optional)", maxLength: 600, rows: 3 },
            ]}
            onAdd={() => addAchievementItem("leadership", { title: "", organization: "", year: "", detail: "" })}
            onChange={(index, field, value) => updateAchievementItem("leadership", index, field, value)}
            onMove={(index, direction) => moveAchievementItem("leadership", index, direction)}
            onRemove={index => removeAchievementItem("leadership", index)}
          />

          <footer className="admin-save-bar">
            <p className="eyebrow muted">{updatedAt ? `Last saved ${new Date(updatedAt).toLocaleString()}` : "Not saved yet"}</p>
            {status && <p className="admin-notice success" role="status">{status}</p>}
            <button className="admin-button primary" type="submit" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save achievements"}
            </button>
          </footer>
        </form>
      )}

      {activeTab === "messages" && (
        <section className="admin-messages">
          <div className="admin-panel-heading">
            <div><p className="eyebrow muted">Contact inbox</p><h2>Messages</h2></div>
            <button className="admin-button" type="button" onClick={loadDashboard}>Refresh</button>
          </div>
          {submissions.length === 0
            ? <p className="admin-empty">No contact messages yet.</p>
            : submissions.map(submission => (
              <article className={`admin-message ${submission.is_read ? "" : "unread"}`} key={submission.id}>
                <div className="admin-message-header">
                  <div>
                    <h3>{submission.name}</h3>
                    <a href={`mailto:${submission.email}`}>{submission.email}</a>
                  </div>
                  <time className="eyebrow muted" dateTime={submission.created_at}>
                    {new Date(submission.created_at).toLocaleString()}
                  </time>
                </div>
                <p className="admin-message-body">{submission.message}</p>
                <div className="admin-message-actions">
                  <button className="admin-text-button" type="button" onClick={() => updateSubmission(submission.id, !submission.is_read)}>
                    Mark as {submission.is_read ? "unread" : "read"}
                  </button>
                  <button className="admin-text-button danger" type="button" onClick={() => deleteSubmission(submission.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
        </section>
      )}
    </main>
  );
}
