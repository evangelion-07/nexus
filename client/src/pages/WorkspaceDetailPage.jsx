import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpenText, CheckSquare2, FolderKanban, MailPlus, Pencil, Plus, Trash2, UserPlus, UsersRound } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { ConfirmModal, EmptyState, Loading, Modal, Notice } from "../components/Feedback.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { idOf } from "../lib/format.js";

export default function WorkspaceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState("");
  const [confirmState, setConfirmState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [projectValues, setProjectValues] = useState({ name: "", description: "", status: "Active", workspaceId: id });
  const [workspaceValues, setWorkspaceValues] = useState({ name: "", description: "" });
  const [memberEmail, setMemberEmail] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [workspaceResponse, projectResponse] = await Promise.all([api.get(`/workspaces/${id}`), api.get("/projects", { params: { workspaceId: id } })]);
      setWorkspace(workspaceResponse.data.data);
      setProjects(projectResponse.data.data);
      setWorkspaceValues({ name: workspaceResponse.data.data.name, description: workspaceResponse.data.data.description || "" });
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/workspaces/${id}`), api.get("/projects", { params: { workspaceId: id } })]).then(([workspaceResponse, projectResponse]) => {
      if (!active) return;
      setWorkspace(workspaceResponse.data.data);
      setProjects(projectResponse.data.data);
      setWorkspaceValues({ name: workspaceResponse.data.data.name, description: workspaceResponse.data.data.description || "" });
    }).catch((problem) => { if (active) setError(getErrorMessage(problem)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const createProject = async (values) => {
    setBusy(true); setError("");
    try { await api.post("/projects", { ...values, workspaceId: id }); setModal(""); await refresh(); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const saveWorkspace = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try { await api.patch(`/workspaces/${id}`, workspaceValues); setModal(""); await refresh(); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const addMember = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try { await api.post(`/workspaces/${id}/members`, { email: memberEmail, role: "member" }); setMemberEmail(""); setModal(""); await refresh(); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const deleteWorkspace = async () => {
    setBusy(true);
    try { await api.delete(`/workspaces/${id}`); navigate("/workspaces"); }
    catch (problem) { setError(getErrorMessage(problem)); setConfirmState(null); }
    finally { setBusy(false); }
  };
  const removeMember = async (member) => {
    setBusy(true);
    try { await api.delete(`/workspaces/${id}/members/${member._id}`); setConfirmState(null); await refresh(); }
    catch (problem) { setError(getErrorMessage(problem)); setConfirmState(null); }
    finally { setBusy(false); }
  };

  if (loading) return <Loading label="Loading workspace" />;
  if (!workspace) return <div className="page-stack"><Notice>{error || "Workspace not found."}</Notice><Link className="button button-secondary" to="/workspaces"><ArrowLeft size={16} /> Workspaces</Link></div>;
  const currentUserId = idOf(user);
  const currentMembership = workspace.members?.find((member) => idOf(member.user) === currentUserId);
  const canManage = ["owner", "admin"].includes(currentMembership?.role);
  const isOwner = currentMembership?.role === "owner" || idOf(workspace.owner) === currentUserId;

  return <div className="page-stack">
    <Link className="back-link" to="/workspaces"><ArrowLeft size={15} /> All workspaces</Link>
    <PageHeading eyebrow="TEAM WORKSPACE" title={workspace.name} description={workspace.description || "A shared home for projects, knowledge and next steps."} actions={<>{canManage && <button className="button button-secondary" onClick={() => setModal("edit")}><Pencil size={15} /> Edit</button>}<button className="button button-primary" onClick={() => { setProjectValues({ name: "", description: "", status: "Active", workspaceId: id }); setModal("project"); }}><Plus size={16} /> New project</button></>} />
    <Notice>{error}</Notice>
    <div className="workspace-stat-grid"><div className="surface workspace-stat"><span className="metric-icon violet"><FolderKanban size={18} /></span><span><strong>{projects.length}</strong><small>Projects</small></span></div><div className="surface workspace-stat"><span className="metric-icon blue"><UsersRound size={18} /></span><span><strong>{workspace.members?.length || 1}</strong><small>Members</small></span></div><div className="surface workspace-stat"><span className="metric-icon amber"><BookOpenText size={18} /></span><span><strong>Shared</strong><small>Knowledge library</small></span></div><div className="surface workspace-stat"><span className="metric-icon green"><CheckSquare2 size={18} /></span><span><strong>One view</strong><small>Tasks & deadlines</small></span></div></div>
    <div className="workspace-detail-grid">
      <section className="surface detail-main-panel"><div className="section-heading"><div><span className="eyebrow">WORK IN MOTION</span><h3>Projects</h3></div><button className="button button-soft button-small" onClick={() => { setProjectValues({ name: "", description: "", status: "Active", workspaceId: id }); setModal("project"); }}><Plus size={14} /> Add project</button></div>
        {projects.length ? <div className="project-list">{projects.map((project) => <Link to={`/projects/${project._id}`} className="project-row" key={project._id}><span className="project-row-icon"><FolderKanban size={17} /></span><span className="project-row-main"><strong>{project.name}</strong><small>{project.description || "No description yet"}</small></span><span className={`status-pill status-${project.status.toLowerCase().replaceAll(" ", "-")}`}>{project.status}</span><ArrowRight size={15} className="muted-arrow" /></Link>)}</div> : <EmptyState icon={FolderKanban} title="No projects yet" action={<button className="button button-primary" onClick={() => setModal("project")}><Plus size={15} /> Create a project</button>}>Start a project to give your team's tasks a shared destination.</EmptyState>}
      </section>
      <aside className="surface members-panel"><div className="section-heading"><div><span className="eyebrow">PEOPLE</span><h3>Members</h3></div>{canManage && <button className="icon-button add-member-button" onClick={() => setModal("member")} aria-label="Add member"><UserPlus size={17} /></button>}</div>
        <div className="member-list">{workspace.members?.map((member) => <div className="member-row" key={member.user?._id}><span className="avatar member-avatar">{(member.user?.name || "U").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span><span className="member-main"><strong>{member.user?.name || "Workspace member"}</strong><small>{member.user?.email || ""}</small></span><span className="member-role">{member.role}</span>{member.role !== "owner" && canManage && <button className="icon-button remove-member" onClick={() => setConfirmState({ type: "member", member: member.user })} aria-label={`Remove ${member.user?.name}`}><Trash2 size={14} /></button>}</div>)}</div>
        {canManage && <button className="button button-secondary button-full invite-button" onClick={() => setModal("member")}><MailPlus size={15} /> Invite a teammate</button>}
        {isOwner && <div className="danger-zone"><span>Workspace settings</span><button className="text-danger" onClick={() => setConfirmState({ type: "workspace" })}>Delete workspace</button></div>}
      </aside>
    </div>
    {modal === "project" && <Modal title="Create a project" subtitle="Keep a team's goals and work connected." onClose={() => setModal("")}><ProjectForm workspaces={[{ _id: id, name: workspace.name }]} initial={projectValues} onSubmit={createProject} onCancel={() => setModal("")} busy={busy} /></Modal>}
    {modal === "edit" && <Modal title="Edit workspace" onClose={() => setModal("")}><form className="form-stack" onSubmit={saveWorkspace}><label className="field"><span>Name</span><input required minLength={2} maxLength={100} value={workspaceValues.name} onChange={(event) => setWorkspaceValues({ ...workspaceValues, name: event.target.value })} /></label><label className="field"><span>Description</span><textarea rows={3} maxLength={2000} value={workspaceValues.description} onChange={(event) => setWorkspaceValues({ ...workspaceValues, description: event.target.value })} /></label><div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setModal("")}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></Modal>}
    {modal === "member" && <Modal title="Invite a teammate" subtitle="They need an existing Nexus account to join." onClose={() => setModal("")}><form className="form-stack" onSubmit={addMember}><label className="field"><span>Teammate email</span><input type="email" required autoFocus value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="teammate@company.com" /></label><div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setModal("")}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Adding…" : "Add member"}</button></div></form></Modal>}
    {confirmState?.type === "workspace" && <ConfirmModal title="Delete workspace?" message={`Delete “${workspace.name}” and all of its projects, documents, and tasks?`} confirmLabel="Delete workspace" busy={busy} onConfirm={deleteWorkspace} onClose={() => setConfirmState(null)} />}
    {confirmState?.type === "member" && <ConfirmModal title="Remove member?" message={`Remove ${confirmState.member?.name || "this member"} from ${workspace.name}?`} confirmLabel="Remove member" busy={busy} onConfirm={() => removeMember(confirmState.member)} onClose={() => setConfirmState(null)} />}
  </div>;
}
