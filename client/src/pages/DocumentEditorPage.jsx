import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Eye, FileText, Save, Sparkles, Trash2, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import api, { getErrorMessage } from "../api.js";
import { ConfirmModal, EmptyState, Loading, Notice } from "../components/Feedback.jsx";
import { idOf } from "../lib/format.js";

const blank = { title: "", content: "", category: "General", tags: "", workspaceId: "", projectId: "" };

export default function DocumentEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [values, setValues] = useState({ ...blank, workspaceId: searchParams.get("workspaceId") || "", projectId: searchParams.get("projectId") || "" });
  const [workspaces, setWorkspaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    api.get("/workspaces").then(({ data }) => setWorkspaces(data.data)).catch((problem) => setError(getErrorMessage(problem)));
    if (id) api.get(`/documents/${id}`).then(({ data }) => {
      const document = data.data;
      setValues({ title: document.title, content: document.content || "", category: document.category, tags: (document.tags || []).join(", "), workspaceId: idOf(document.workspace), projectId: idOf(document.project) });
    }).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!values.workspaceId) return;
    let active = true;
    api.get("/projects", { params: { workspaceId: values.workspaceId } }).then(({ data }) => {
      if (active) setProjects(data.data);
    }).catch((problem) => { if (active) setError(getErrorMessage(problem)); });
    return () => { active = false; };
  }, [values.workspaceId]);

  const visibleProjects = values.workspaceId ? projects : [];

  const wordCount = useMemo(() => values.content.trim() ? values.content.trim().split(/\s+/).length : 0, [values.content]);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const payload = { title: values.title, content: values.content, category: values.category, tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean), workspaceId: values.workspaceId, projectId: values.projectId || null };
    try {
      if (id) { await api.patch(`/documents/${id}`, { ...payload, workspaceId: undefined }); setSuccess("Document saved."); }
      else { const { data } = await api.post("/documents", payload); navigate(`/documents/${data.data._id}`, { replace: true }); }
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const deleteDocument = async () => {
    setBusy(true);
    try { await api.delete(`/documents/${id}`); navigate("/documents"); }
    catch (problem) { setError(getErrorMessage(problem)); setConfirmDelete(false); }
    finally { setBusy(false); }
  };
  const askAI = () => navigate(`/assistant?documentId=${id || ""}&workspaceId=${values.workspaceId}`);

  if (loading) return <Loading label="Opening document" />;
  if (!workspaces.length) return <div className="page-stack"><Link className="back-link" to="/documents"><ArrowLeft size={15} /> Knowledge library</Link><EmptyState icon={FileText} title="Create a workspace first" action={<Link className="button button-primary" to="/workspaces">Open workspaces</Link>}>Documents live in a shared workspace.</EmptyState></div>;
  return <div className="page-stack editor-page">
    <div className="editor-topline"><Link className="back-link" to="/documents"><ArrowLeft size={15} /> Knowledge library</Link><div className="editor-top-actions"><span className="editor-count">{wordCount} words</span>{id && <button className="button button-quiet-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Delete</button>}<button className="button button-primary" onClick={save} disabled={busy || !values.workspaceId}><Save size={15} /> {busy ? "Saving…" : "Save document"}</button></div></div>
    <Notice>{error}</Notice><Notice kind="success">{success}</Notice>
    <form className="surface editor-card" onSubmit={save}>
      <div className="editor-form-meta"><label className="field"><span>Workspace</span><select required disabled={Boolean(id)} value={values.workspaceId} onChange={(event) => { const next = event.target.value; setValues({ ...values, workspaceId: next, projectId: "" }); if (!next) setProjects([]); }}><option value="">Choose a workspace</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select></label><label className="field"><span>Project</span><select value={values.projectId} onChange={(event) => setValues({ ...values, projectId: event.target.value })} disabled={!values.workspaceId}><option value="">No project linked</option>{visibleProjects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label><label className="field"><span>Category</span><select value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value })}>{["General", "Engineering", "Product", "Meeting notes", "Research", "Process"].map((category) => <option key={category}>{category}</option>)}</select></label></div>
      <label className="document-title-field"><span className="sr-only">Document title</span><input required minLength={2} maxLength={180} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} placeholder="Give this document a title…" /></label>
      <label className="field tags-field"><span>Tags <small>· separate with commas</small></span><input value={values.tags} onChange={(event) => setValues({ ...values, tags: event.target.value })} placeholder="decisions, onboarding, research" /></label>
      <div className="editor-toolbar"><span><FileText size={15} /> Markdown supported</span><button type="button" className={`preview-toggle ${preview ? "selected" : ""}`} onClick={() => setPreview(!preview)}>{preview ? <X size={14} /> : <Eye size={14} />}{preview ? "Edit" : "Preview"}</button><button type="button" className="text-link" onClick={askAI} disabled={!values.workspaceId}><Sparkles size={14} /> Ask AI about this doc</button></div>
      {preview ? <div className="markdown-preview"><ReactMarkdown>{values.content || "_Your document preview will appear here._"}</ReactMarkdown></div> : <textarea className="markdown-editor" value={values.content} onChange={(event) => setValues({ ...values, content: event.target.value })} placeholder={'Write in Markdown…\n\n## Context\nWhat should the team know?\n\n## Decisions\n- Capture the important calls here'} />}
    </form>
    {confirmDelete && <ConfirmModal title="Delete document?" message={`Delete “${values.title}”? This cannot be undone.`} busy={busy} onConfirm={deleteDocument} onClose={() => setConfirmDelete(false)} />}
  </div>;
}
