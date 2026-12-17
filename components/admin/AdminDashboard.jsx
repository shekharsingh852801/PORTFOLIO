"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_CONTENT_IMAGE_DATA_URL_LENGTH } from "../../lib/content/site-content-schema.mjs";

const MAX_CONTENT_IMAGE_FILE_SIZE = 12 * 1024 * 1024;
const MAX_CONTENT_IMAGE_DIMENSION = 1280;

async function encodeContentImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > MAX_CONTENT_IMAGE_FILE_SIZE) throw new Error("Choose an image smaller than 12 MB.");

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

function TextArea({ label, value, onChange, maxLength, rows = 4 }) {
  return (
    <label className="admin-field">
      <span className="eyebrow muted">{label}</span>
      <textarea value={value} onChange={event => onChange(event.target.value)} maxLength={maxLength} rows={rows} />
    </label>
  );
}

export default function AdminDashboard() {
  const [content, setContent] = useState(null);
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

  async function uploadContentImage(event, onUpload) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    try {
      const image = await encodeContentImage(file);
      onUpload(image);
    } catch (uploadError) {
      setError(uploadError.message || "Unable to process this project image.");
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

  async function saveContent(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.assign("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Unable to save site content.");
      setContent(result.content);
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
                      onChange={event => uploadContentImage(event, image => updateProject(index, "image", image))} />
                  </label>
                  {project.image && (
                    <div className="admin-image-preview">
                      <img src={project.image} alt={`${project.title || "Project"} thumbnail preview`} />
                      <button className="admin-text-button" type="button" onClick={() => updateProject(index, "image", "")}>
                        Remove image
                      </button>
                    </div>
                  )}
                  <p className="eyebrow muted">Images are compressed to fit under 280 KB and stored with site content.</p>
                </div>
                <TextArea label="Description (wrap words in ** to highlight)" value={project.desc} maxLength={1200}
                  onChange={value => updateProject(index, "desc", value)} rows={3} />
              </article>
            ))}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><p className="eyebrow muted">04 · About</p><h2>Profile & skills</h2></div></div>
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
            <Field label="Skills (comma-separated, max 12)" value={content.about.skills.join(", ")} maxLength={500}
              onChange={value => update(["about", "skills"], value.split(",").map(skill => skill.trim()).filter(Boolean))} />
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
