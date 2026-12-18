import { useEffect, useState } from "react";
import { ArrowRight, Boxes, Plus, UsersRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import { EmptyState, Loading, Modal, Notice } from "../components/Feedback.jsx";

export default function WorkspacePage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ name: "", description: "" });
  const navigate = useNavigate();

  const refresh = () => api.get("/workspaces").then(({ data }) => setWorkspaces(data.data)).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  useEffect(() => { refresh(); }, []);

  const createWorkspace = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const { data } = await api.post("/workspaces", values);
      setModal(false); navigate(`/workspaces/${data.data._id}`);
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };

  if (loading) return <Loading label="Loading workspaces" />;
  return <div className="page-stack">
    <PageHeading eyebrow="SHARED CONTEXT" title="Workspaces" description="Bring people, projects and knowledge together around the work they share." actions={<button className="button button-primary" onClick={() => { setValues({ name: "", description: "" }); setModal(true); }}><Plus size={16} /> Create workspace</button>} />
    <Notice>{error}</Notice>
    {workspaces.length ? <div className="workspace-grid">{workspaces.map((workspace, index) => <Link className="workspace-card surface" to={`/workspaces/${workspace._id}`} key={workspace._id}>
      <div className={`workspace-card-mark mark-${index % 4}`}><Boxes size={20} /></div><span className="card-arrow"><ArrowRight size={17} /></span>
      <span className="eyebrow">TEAM WORKSPACE</span><h3>{workspace.name}</h3><p>{workspace.description || "A shared home for this team's projects and knowledge."}</p>
      <div className="workspace-card-foot"><span><UsersRound size={15} /> {workspace.members?.length || (workspace.owner ? 1 : 0)} members</span><span>Updated {new Date(workspace.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>
    </Link>)}</div> : <EmptyState icon={Boxes} title="Start with a workspace" action={<button className="button button-primary" onClick={() => setModal(true)}><Plus size={16} /> Create your first workspace</button>}>A workspace gives your team a shared home for projects, docs and tasks.</EmptyState>}
    {modal && <Modal title="Create a workspace" subtitle="Start a shared space for your team's work." onClose={() => setModal(false)}><form className="form-stack" onSubmit={createWorkspace}><label className="field"><span>Workspace name</span><input required minLength={2} maxLength={100} autoFocus value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="e.g. Product team" /></label><label className="field"><span>Description</span><textarea rows={3} maxLength={2000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} placeholder="What will your team work on here?" /></label><div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Creating…" : "Create workspace"}</button></div></form></Modal>}
  </div>;
}
