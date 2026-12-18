import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FolderKanban, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { EmptyState, Loading, Modal, Notice } from "../components/Feedback.jsx";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [workspaceFilter, setWorkspaceFilter] = useState("");
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ name: "", description: "", status: "Active", workspaceId: "" });

  useEffect(() => {
    Promise.all([api.get("/projects"), api.get("/workspaces")]).then(([projectResponse, workspaceResponse]) => {
      setProjects(projectResponse.data.data); setWorkspaces(workspaceResponse.data.data);
    }).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => projects.filter((project) => {
    const nameMatch = `${project.name} ${project.description}`.toLowerCase().includes(query.toLowerCase());
    const workspaceMatch = !workspaceFilter || project.workspace === workspaceFilter || project.workspace?._id === workspaceFilter;
    return nameMatch && workspaceMatch;
  }), [projects, query, workspaceFilter]);

  const createProject = async (formValues) => {
    setBusy(true); setError("");
    try { const { data } = await api.post("/projects", formValues); setProjects((items) => [data.data, ...items]); setModal(false); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };

  if (loading) return <Loading label="Loading projects" />;
  return <div className="page-stack">
    <PageHeading eyebrow="FOCUS & FOLLOW THROUGH" title="Projects" description="Give a goal its own home, with the documents and tasks that move it along." actions={<button className="button button-primary" disabled={!workspaces.length} onClick={() => { setValues({ name: "", description: "", status: "Active", workspaceId: workspaces[0]?._id || "" }); setModal(true); }}><Plus size={16} /> New project</button>} />
    <Notice>{error}</Notice>
    <div className="toolbar surface"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" /></label><select className="toolbar-select" value={workspaceFilter} onChange={(event) => setWorkspaceFilter(event.target.value)}><option value="">All workspaces</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select><span className="result-count">{visible.length} {visible.length === 1 ? "project" : "projects"}</span></div>
    {visible.length ? <div className="project-grid">{visible.map((project, index) => <Link key={project._id} to={`/projects/${project._id}`} className="surface project-card"><div className="project-card-top"><span className={`project-card-mark pmark-${index % 4}`}><FolderKanban size={19} /></span><span className={`status-pill status-${project.status.toLowerCase().replaceAll(" ", "-")}`}>{project.status}</span></div><h3>{project.name}</h3><p>{project.description || "Add a description to give your team a little more context."}</p><div className="project-card-foot"><span>{workspaces.find((workspace) => workspace._id === (project.workspace?._id || project.workspace))?.name || "Team workspace"}</span><ArrowRight size={16} /></div></Link>)}</div> : workspaces.length ? <EmptyState icon={FolderKanban} title={query || workspaceFilter ? "No projects found" : "Create your first project"} action={!query && !workspaceFilter && <button className="button button-primary" onClick={() => { setValues({ name: "", description: "", status: "Active", workspaceId: workspaces[0]?._id }); setModal(true); }}><Plus size={16} /> New project</button>}>Try another search or create a project to get started.</EmptyState> : <EmptyState icon={FolderKanban} title="Create a workspace first" action={<Link to="/workspaces" className="button button-primary">Open workspaces <ArrowRight size={15} /></Link>}>Projects live inside a workspace so your team can work together.</EmptyState>}
    {modal && <Modal title="Create a project" subtitle="Choose a workspace to keep the team in sync." onClose={() => setModal(false)}><ProjectForm workspaces={workspaces} initial={values} onSubmit={createProject} onCancel={() => setModal(false)} busy={busy} /></Modal>}
  </div>;
}
