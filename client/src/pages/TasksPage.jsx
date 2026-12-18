import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, CheckSquare2, Circle, Columns3, List, Plus, Search, Trash2, UserRound } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import { ConfirmModal, EmptyState, Loading, Modal, Notice } from "../components/Feedback.jsx";
import { formatDate, idOf } from "../lib/format.js";

const statuses = ["To Do", "In Progress", "Review", "Completed"];
const priorities = ["Low", "Medium", "High", "Critical"];
const blank = { title: "", description: "", status: "To Do", priority: "Medium", dueDate: "", workspaceId: "", projectId: "", assigneeId: "" };

export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [workspaceFilter, setWorkspaceFilter] = useState(searchParams.get("workspaceId") || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [view, setView] = useState("board");
  const [modal, setModal] = useState(false);
  const [confirmTask, setConfirmTask] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState("");
  const [dragOverStatus, setDragOverStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState(() => ({ ...blank, workspaceId: searchParams.get("workspaceId") || "", projectId: searchParams.get("projectId") || "" }));

  const refreshTasks = () => api.get("/tasks").then(({ data }) => setTasks(data.data)).catch((problem) => setError(getErrorMessage(problem)));
  useEffect(() => {
    Promise.all([api.get("/tasks"), api.get("/workspaces"), api.get("/projects")]).then(([taskResult, workspaceResult, projectResult]) => {
      setTasks(taskResult.data.data); setWorkspaces(workspaceResult.data.data); setProjects(projectResult.data.data);
    }).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!values.workspaceId) return;
    let active = true;
    api.get(`/workspaces/${values.workspaceId}`).then(({ data }) => {
      if (active) setMembers(data.data.members || []);
    }).catch((problem) => { if (active) setError(getErrorMessage(problem)); });
    return () => { active = false; };
  }, [values.workspaceId]);

  const visibleMembers = values.workspaceId ? members : [];
  const filterMembers = useMemo(() => {
    const map = new Map();
    for (const workspace of workspaces) {
      for (const member of workspace.members || []) {
        const uid = idOf(member.user);
        if (uid && !map.has(uid)) map.set(uid, member.user?.name || "Workspace member");
      }
    }
    return [...map.entries()];
  }, [workspaces]);

  const visible = useMemo(() => tasks.filter((task) => {
    const searchMatch = `${task.title} ${task.description}`.toLowerCase().includes(query.toLowerCase());
    const workspaceMatch = !workspaceFilter || idOf(task.workspace) === workspaceFilter;
    const statusMatch = !statusFilter || task.status === statusFilter;
    const priorityMatch = !priorityFilter || task.priority === priorityFilter;
    const assigneeMatch = !assigneeFilter || (assigneeFilter === "unassigned" ? !task.assignee : task.assignee?._id === assigneeFilter);
    return searchMatch && workspaceMatch && statusMatch && priorityMatch && assigneeMatch;
  }), [tasks, query, workspaceFilter, statusFilter, priorityFilter, assigneeFilter]);

  const openNew = () => {
    setValues({ ...blank, workspaceId: workspaceFilter || searchParams.get("workspaceId") || workspaces[0]?._id || "", projectId: searchParams.get("projectId") || "" });
    setModal("new");
  };
  const openEdit = (task) => {
    setValues({
      title: task.title, description: task.description || "", status: task.status, priority: task.priority,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
      workspaceId: idOf(task.workspace), projectId: idOf(task.project), assigneeId: idOf(task.assignee), _id: task._id,
    });
    setModal("edit");
  };

  const saveTask = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    const payload = { title: values.title, description: values.description, status: values.status, priority: values.priority, dueDate: values.dueDate || null, projectId: values.projectId || null, assigneeId: values.assigneeId || null };
    try {
      if (modal === "edit") await api.patch(`/tasks/${values._id}`, payload);
      else await api.post("/tasks", { ...payload, workspaceId: values.workspaceId });
      setModal(false); await refreshTasks();
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const changeStatus = async (task, status) => {
    if (task.status === status) return;
    setTasks((items) => items.map((item) => (item._id === task._id ? { ...item, status } : item)));
    try { await api.patch(`/tasks/${task._id}`, { status }); await refreshTasks(); }
    catch (problem) { setError(getErrorMessage(problem)); await refreshTasks(); }
  };
  const handleDrop = (status) => {
    const task = tasks.find((item) => item._id === draggedTaskId);
    setDraggedTaskId("");
    setDragOverStatus("");
    if (task && task.status !== status) changeStatus(task, status);
  };
  const deleteTask = async (task) => {
    setBusy(true);
    try { await api.delete(`/tasks/${task._id}`); setTasks((items) => items.filter((item) => item._id !== task._id)); setConfirmTask(null); }
    catch (problem) { setError(getErrorMessage(problem)); setConfirmTask(null); }
    finally { setBusy(false); }
  };

  if (loading) return <Loading label="Loading tasks" />;
  const projectOptions = projects.filter((project) => !values.workspaceId || idOf(project.workspace) === values.workspaceId);
  return <div className="page-stack">
    <PageHeading eyebrow="MAKE PROGRESS VISIBLE" title="Tasks" description="Clear owners, useful priorities and deadlines your team can trust." actions={<button className="button button-primary" disabled={!workspaces.length} onClick={openNew}><Plus size={16} /> Add task</button>} />
    <Notice>{error}</Notice>
    <div className="toolbar surface task-toolbar"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" /></label><select className="toolbar-select" value={workspaceFilter} onChange={(event) => setWorkspaceFilter(event.target.value)}><option value="">All workspaces</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select><select className="toolbar-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select><select className="toolbar-select" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">All priorities</option>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select><select className="toolbar-select assignee-filter" value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}><option value="">Anyone</option><option value="unassigned">Unassigned</option>{filterMembers.map(([uid, name]) => <option key={uid} value={uid}>{name}</option>)}</select><span className="view-toggle"><button className={view === "board" ? "selected" : ""} onClick={() => setView("board")} title="Kanban view"><Columns3 size={16} /></button><button className={view === "list" ? "selected" : ""} onClick={() => setView("list")} title="List view"><List size={16} /></button></span></div>
    {visible.length ? view === "board" ? <div className="kanban-board">{statuses.map((status, index) => <section className={`kanban-column ${dragOverStatus === status ? "is-drop-target" : ""}`} key={status} onDragOver={(event) => { event.preventDefault(); if (dragOverStatus !== status) setDragOverStatus(status); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOverStatus(""); }} onDrop={(event) => { event.preventDefault(); handleDrop(status); }}><div className="kanban-column-heading"><span className={`kanban-dot kdot-${index}`} /><h3>{status}</h3><span className="kanban-count">{visible.filter((task) => task.status === status).length}</span><button className="icon-button add-task-inline" onClick={() => { setValues({ ...blank, status, workspaceId: workspaceFilter || workspaces[0]?._id || "" }); setModal("new"); }} aria-label={`Add ${status} task`}><Plus size={15} /></button></div><div className="kanban-cards">{visible.filter((task) => task.status === status).map((task) => <TaskCard key={task._id} task={task} dragging={draggedTaskId === task._id} onDragStart={() => setDraggedTaskId(task._id)} onDragEnd={() => { setDraggedTaskId(""); setDragOverStatus(""); }} onEdit={() => openEdit(task)} onDelete={() => setConfirmTask(task)} onStatus={changeStatus} />)}</div>{visible.filter((task) => task.status === status).length === 0 && <div className="kanban-empty">Drop a task here</div>}</section>)}</div> : <div className="surface task-table-wrap"><table className="task-table"><thead><tr><th>Task</th><th>Project</th><th>Priority</th><th>Assignee</th><th>Due date</th><th>Status</th><th /></tr></thead><tbody>{visible.map((task) => <tr key={task._id}><td><button className="task-title-button" onClick={() => openEdit(task)}><span className={task.status === "Completed" ? "check-icon checked" : "check-icon"}>{task.status === "Completed" ? <Check size={13} /> : <Circle size={14} />}</span><span><strong>{task.title}</strong><small>{task.description}</small></span></button></td><td>{task.project?.name || "—"}</td><td><PriorityLabel priority={task.priority} /></td><td>{task.assignee?.name || <span className="text-muted">Unassigned</span>}</td><td>{task.dueDate ? formatDate(task.dueDate, { month: "short", day: "numeric" }) : "—"}</td><td><select className="status-select" value={task.status} onChange={(event) => changeStatus(task, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td><td><button className="icon-button row-delete" onClick={() => setConfirmTask(task)} aria-label="Delete task"><Trash2 size={15} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={CheckSquare2} title={tasks.length ? "No matching tasks" : "A clear next step starts here"} action={workspaces.length && <button className="button button-primary" onClick={openNew}><Plus size={15} /> Add task</button>}>Add tasks to a workspace and give the team a shared view of progress.</EmptyState>}
    {modal && <Modal title={modal === "edit" ? "Edit task" : "Create a task"} subtitle="Keep the next action clear and assignable." onClose={() => setModal(false)}><form className="form-stack" onSubmit={saveTask}><label className="field"><span>Task title</span><input autoFocus required minLength={2} maxLength={180} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} placeholder="What needs to happen?" /></label><label className="field"><span>Description</span><textarea rows={3} maxLength={5000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} placeholder="Add helpful details" /></label><div className="form-row"><label className="field"><span>Workspace</span><select required disabled={modal === "edit"} value={values.workspaceId} onChange={(event) => { const next = event.target.value; setValues({ ...values, workspaceId: next, projectId: "", assigneeId: "" }); if (!next) setMembers([]); }}><option value="">Choose a workspace</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select></label><label className="field"><span>Project</span><select value={values.projectId} onChange={(event) => setValues({ ...values, projectId: event.target.value })}><option value="">No project</option>{projectOptions.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label></div><div className="form-row"><label className="field"><span>Priority</span><select value={values.priority} onChange={(event) => setValues({ ...values, priority: event.target.value })}>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></label><label className="field"><span>Status</span><select value={values.status} onChange={(event) => setValues({ ...values, status: event.target.value })}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div><div className="form-row"><label className="field"><span>Assignee</span><select value={values.assigneeId} onChange={(event) => setValues({ ...values, assigneeId: event.target.value })}><option value="">Unassigned</option>{visibleMembers.map((member) => <option key={idOf(member.user)} value={idOf(member.user)}>{member.user?.name || "Workspace member"}</option>)}</select></label><label className="field"><span>Due date</span><input type="date" value={values.dueDate} onChange={(event) => setValues({ ...values, dueDate: event.target.value })} /></label></div><div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setModal(false)}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : modal === "edit" ? "Save task" : "Create task"}</button></div></form></Modal>}
    {confirmTask && <ConfirmModal title="Delete task?" message={`Delete “${confirmTask.title}”? This cannot be undone.`} busy={busy} onConfirm={() => deleteTask(confirmTask)} onClose={() => setConfirmTask(null)} />}
  </div>;
}

function TaskCard({ task, dragging, onDragStart, onDragEnd, onEdit, onDelete, onStatus }) {
  return <article className={`task-card ${dragging ? "is-dragging" : ""}`} draggable onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", task._id); onDragStart(); }} onDragEnd={onDragEnd}><button className="task-card-main" onClick={onEdit}><div className="task-card-top"><PriorityLabel priority={task.priority} />{task.dueDate && <span className="task-card-date"><CalendarDays size={12} />{formatDate(task.dueDate, { month: "short", day: "numeric" })}</span>}</div><h4>{task.title}</h4>{task.description && <p>{task.description}</p>}</button><div className="task-card-foot"><span className="task-assignee"><UserRound size={13} />{task.assignee?.name || "Unassigned"}</span><div className="task-card-actions"><select aria-label="Move task to status" value={task.status} onChange={(event) => onStatus(task, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select><button className="icon-button" onClick={onDelete} aria-label={`Delete ${task.title}`}><Trash2 size={13} /></button></div></div></article>;
}

function PriorityLabel({ priority }) {
  return <span className={`priority-label priority-${priority.toLowerCase()}`}><i />{priority}</span>;
}
