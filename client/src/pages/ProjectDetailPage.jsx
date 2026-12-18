import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpenText, CheckSquare2, FilePlus2, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { ConfirmModal, EmptyState, Loading, Modal, Notice } from "../components/Feedback.jsx";
import { formatDate, idOf } from "../lib/format.js";

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(`/projects/${id}`),
      api.get("/documents", { params: { projectId: id } }),
      api.get("/tasks", { params: { projectId: id } }),
    ]).then(([projectResult, documentResult, taskResult]) => {
      if (!active) return;
      setProject(projectResult.data.data);
      setDocuments(documentResult.data.data);
      setTasks(taskResult.data.data);
    }).catch((problem) => {
      if (active) setError(getErrorMessage(problem));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  const updateProject = async (values) => {
    setBusy(true); setError("");
    try { const { data } = await api.patch(`/projects/${id}`, { name: values.name, description: values.description, status: values.status }); setProject(data.data); setModal(false); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const deleteProject = async () => {
    setBusy(true);
    try { await api.delete(`/projects/${id}`); navigate("/projects"); }
    catch (problem) { setError(getErrorMessage(problem)); setConfirmDelete(false); }
    finally { setBusy(false); }
  };

  if (loading) return <Loading label="Loading project" />;
  if (!project) return <div className="page-stack"><Notice>{error || "Project not found."}</Notice><Link className="button button-secondary" to="/projects"><ArrowLeft size={16} /> Projects</Link></div>;
  const workspaceId = idOf(project.workspace);

  return <div className="page-stack">
    <Link className="back-link" to="/projects"><ArrowLeft size={15} /> All projects</Link>
    <PageHeading eyebrow="PROJECT DETAILS" title={project.name} description={project.description || "Keep the work and context for this goal together."} actions={<><button className="button button-secondary" onClick={() => setModal(true)}><Pencil size={15} /> Edit project</button><button className="button button-quiet-danger" onClick={() => setConfirmDelete(true)} aria-label="Delete project"><Trash2 size={15} /></button></>} />
    <Notice>{error}</Notice>
    <div className="project-detail-meta"><span className={`status-pill status-${project.status.toLowerCase().replaceAll(" ", "-")}`}>{project.status}</span><span>Created {formatDate(project.createdAt)}</span><span>Owner: {project.owner?.name || "Team member"}</span><Link to={`/workspaces/${workspaceId}`}>{project.workspace?.name || "Workspace"} <ArrowRight size={13} /></Link></div>
    <div className="project-detail-metrics"><div className="surface"><span className="metric-icon amber"><BookOpenText size={18} /></span><span><strong>{documents.length}</strong><small>Knowledge docs</small></span><Link to={`/documents/new?workspaceId=${workspaceId}&projectId=${id}`} aria-label="Create document"><Plus size={16} /></Link></div><div className="surface"><span className="metric-icon green"><CheckSquare2 size={18} /></span><span><strong>{tasks.length}</strong><small>Project tasks</small></span><Link to={`/tasks?workspaceId=${workspaceId}&projectId=${id}`} aria-label="Open project tasks"><Plus size={16} /></Link></div></div>
    <div className="project-detail-grid"><section className="surface detail-main-panel"><div className="section-heading"><div><span className="eyebrow">PROJECT CONTEXT</span><h3>Knowledge</h3></div><Link className="button button-soft button-small" to={`/documents/new?workspaceId=${workspaceId}&projectId=${id}`}><FilePlus2 size={14} /> New document</Link></div>
      {documents.length ? <div className="project-asset-list">{documents.map((doc) => <Link className="asset-row" to={`/documents/${doc._id}`} key={doc._id}><span className="asset-icon doc"><BookOpenText size={16} /></span><span><strong>{doc.title}</strong><small>{doc.category} · Updated {formatDate(doc.updatedAt, { month: "short", day: "numeric" })}</small></span><ArrowRight size={15} /></Link>)}</div> : <EmptyState icon={BookOpenText} title="No project docs yet" action={<Link className="text-link" to={`/documents/new?workspaceId=${workspaceId}&projectId=${id}`}>Create a document <ArrowRight size={14} /></Link>}>Add notes and decisions where the whole project team can find them.</EmptyState>}
    </section><section className="surface detail-main-panel"><div className="section-heading"><div><span className="eyebrow">NEXT STEPS</span><h3>Tasks</h3></div><Link className="button button-soft button-small" to={`/tasks?workspaceId=${workspaceId}&projectId=${id}`}><Plus size={14} /> Add a task</Link></div>
      {tasks.length ? <div className="project-asset-list">{tasks.map((task) => <div className="asset-row task-asset" key={task._id}><span className="asset-icon task"><CheckSquare2 size={16} /></span><span><strong>{task.title}</strong><small>{task.status} · {task.priority}{task.dueDate ? ` · Due ${formatDate(task.dueDate, { month: "short", day: "numeric" })}` : ""}</small></span><span className={`priority-dot priority-${task.priority.toLowerCase()}`} /></div>)}</div> : <EmptyState icon={CheckSquare2} title="No project tasks yet" action={<Link className="text-link" to={`/tasks?workspaceId=${workspaceId}&projectId=${id}`}>Plan the next step <ArrowRight size={14} /></Link>}>Break the goal into clear, owned next steps.</EmptyState>}
    </section></div>
    {modal && <Modal title="Edit project" onClose={() => setModal(false)}><ProjectForm workspaces={[{ _id: workspaceId, name: project.workspace?.name || "Workspace" }]} initial={{ name: project.name, description: project.description, status: project.status, workspaceId }} onSubmit={updateProject} onCancel={() => setModal(false)} busy={busy} /></Modal>}
    {confirmDelete && <ConfirmModal title="Delete project?" message={`Delete “${project.name}”? Its documents and tasks will remain in the workspace.`} busy={busy} onConfirm={deleteProject} onClose={() => setConfirmDelete(false)} />}
  </div>;
}
