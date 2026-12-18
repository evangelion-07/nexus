import { useEffect, useMemo, useState } from "react";
import { Bot, CalendarDays, Check, CheckCircle2, CheckSquare2, Circle, FileText, LoaderCircle, MessageSquareText, Sparkles, WandSparkles } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import { EmptyState, Loading, Notice } from "../components/Feedback.jsx";
import { formatDate } from "../lib/format.js";

const actions = [
  { id: "summarize", title: "Summarize", description: "Get the main idea in a few lines.", icon: FileText },
  { id: "key-points", title: "Key points", description: "Pull out the ideas worth keeping.", icon: Sparkles },
  { id: "action-items", title: "Action items", description: "Find concrete follow-ups in the notes.", icon: CheckSquare2 },
  { id: "generate-tasks", title: "Generate tasks", description: "Draft reviewable tasks from context.", icon: WandSparkles },
  { id: "question", title: "Ask a question", description: "Get an answer grounded in your doc.", icon: MessageSquareText },
];

export default function AssistantPage() {
  const [searchParams] = useSearchParams();
  const [workspaces, setWorkspaces] = useState([]);
  const [workspaceId, setWorkspaceId] = useState(searchParams.get("workspaceId") || "");
  const [projects, setProjects] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [documentId, setDocumentId] = useState(searchParams.get("documentId") || "");
  const [action, setAction] = useState("summarize");
  const [question, setQuestion] = useState("");
  const [content, setContent] = useState("");
  const [result, setResult] = useState(null);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api.get("/workspaces").then(({ data }) => {
      const items = data.data;
      setWorkspaces(items);
      if (items.length) setWorkspaceId((current) => current || items[0]._id);
    }).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    Promise.all([api.get("/projects", { params: { workspaceId } }), api.get("/documents", { params: { workspaceId } })]).then(([projectResponse, documentResponse]) => {
      if (!active) return;
      setProjects(projectResponse.data.data);
      setDocuments(documentResponse.data.data);
      setDocumentId((current) => (current && !documentResponse.data.data.some((document) => document._id === current) ? "" : current));
    }).catch((problem) => { if (active) setError(getErrorMessage(problem)); });
    return () => { active = false; };
  }, [workspaceId]);

  const visibleProjects = workspaceId ? projects : [];
  const visibleDocuments = workspaceId ? documents : [];

  const chosenAction = useMemo(() => actions.find((item) => item.id === action), [action]);
  const run = async (event) => {
    event.preventDefault(); setWorking(true); setError(""); setSuccess(""); setResult(null); setSelectedTasks([]);
    try {
      const { data } = await api.post("/ai", { action, workspaceId, projectId: projectId || null, documentId: documentId || null, question, content });
      setResult(data.data);
      if (data.data.result.tasks) setSelectedTasks(data.data.result.tasks.map((_, index) => index));
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setWorking(false); }
  };
  const saveApprovedTasks = async () => {
    if (!selectedTasks.length || !result) return;
    setSaving(true); setError(""); setSuccess("");
    try {
      const drafts = result.result.tasks.filter((_, index) => selectedTasks.includes(index));
      await Promise.all(drafts.map((task) => api.post("/tasks", {
        title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate || null,
        status: "To Do", workspaceId: result.workspaceId, projectId: result.projectId || null, assigneeId: null,
      })));
      setSuccess(`${drafts.length} approved ${drafts.length === 1 ? "task was" : "tasks were"} added to your workspace.`);
      setSelectedTasks([]);
    } catch (problem) { setError(getErrorMessage(problem)); }
    finally { setSaving(false); }
  };
  const toggleTask = (index) => setSelectedTasks((selected) => selected.includes(index) ? selected.filter((item) => item !== index) : [...selected, index]);

  if (loading) return <Loading label="Preparing assistant" />;
  return <div className="page-stack assistant-page">
    <PageHeading eyebrow="WORK FROM YOUR TEAM'S CONTEXT" title="AI assistant" description="Summarize notes, find next steps and ask questions grounded in your workspace knowledge." />
    <Notice>{error}</Notice><Notice kind="success">{success}</Notice>
    {!workspaces.length ? <EmptyState icon={Bot} title="Create a workspace to get started">The assistant needs a workspace so it can keep context and generated tasks connected.</EmptyState> : <div className="assistant-layout">
      <section className="surface assistant-compose"><div className="assistant-intro"><span className="assistant-orb"><Bot size={22} /></span><div><h3>What would you like help with?</h3><p>Choose the workspace context, then pick an action.</p></div></div>
        <div className="assistant-context-grid"><label className="field"><span>Workspace</span><select value={workspaceId} onChange={(event) => { const next = event.target.value; setWorkspaceId(next); setProjectId(""); setDocumentId(""); if (!next) { setProjects([]); setDocuments([]); } setResult(null); }}><option value="">Choose workspace</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select></label><label className="field"><span>Project context <small>· optional</small></span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">Any project</option>{visibleProjects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label></div>
        <div className="field"><span className="field-label">Choose an action</span><div className="assistant-action-grid">{actions.map(({ id, title, description, icon: Icon }) => <button type="button" onClick={() => { setAction(id); setResult(null); }} className={`assistant-action ${action === id ? "selected" : ""}`} key={id}><span className="action-icon"><Icon size={17} /></span><span><strong>{title}</strong><small>{description}</small></span>{action === id && <CheckCircle2 size={15} className="action-selected" />}</button>)}</div></div>
        <form className="assistant-context-form" onSubmit={run}><label className="field"><span>Knowledge document <small>· optional</small></span><select value={documentId} onChange={(event) => setDocumentId(event.target.value)}><option value="">No document selected</option>{visibleDocuments.map((document) => <option key={document._id} value={document._id}>{document.title}</option>)}</select></label>
          {!documentId && <label className="field"><span>Paste context <small>· optional if a document is selected</small></span><textarea rows={4} maxLength={30000} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Paste notes, a brief or meeting transcript…" /></label>}
          {action === "question" && <label className="field"><span>Your question</span><textarea required rows={3} maxLength={2000} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="What did we decide about the launch timeline?" />{documentId && <small className="field-hint">The answer will use the selected document as its source.</small>}</label>}
          <button className="button button-primary assistant-run" disabled={working || !workspaceId || (!documentId && !content.trim()) || (action === "question" && !question.trim())}>{working ? <><LoaderCircle size={16} className="spin" /> Working with your context…</> : <><Sparkles size={16} /> {chosenAction?.title || "Ask"}</>}</button>
        </form>
        <p className="assistant-privacy"><span className="privacy-dot" /> Your workspace documents are sent to Gemini only when you run an AI action. Generated tasks stay drafts until you approve them.</p>
      </section>
      <section className="surface assistant-result-panel"><div className="section-heading"><div><span className="eyebrow">ASSISTANT OUTPUT</span><h3>{result ? actions.find((item) => item.id === result.action)?.title || "Result" : "Your result"}</h3></div>{result && <span className="model-tag"><Sparkles size={12} /> Gemini</span>}</div>
        {!result ? <div className="assistant-empty"><span className="empty-orbit"><span /><Bot size={24} /></span><h3>Start with your team's knowledge</h3><p>Choose an action and a document or add context to see a grounded answer here.</p><div className="suggestion-chips"><span><FileText size={13} /> Summarize a spec</span><span><CheckSquare2 size={13} /> Draft meeting tasks</span></div></div> : <div className="assistant-result-content"><ResultContent result={result} selectedTasks={selectedTasks} onToggleTask={toggleTask} />{result.result.tasks && <div className="task-approval-bar"><div><strong>{selectedTasks.length} of {result.result.tasks.length} selected</strong><small>Review each draft, then approve the ones to save.</small></div><button className="button button-primary" onClick={saveApprovedTasks} disabled={!selectedTasks.length || saving}>{saving ? "Saving…" : <><Check size={15} /> Approve & save</>}</button></div>}</div>}
      </section>
    </div>}
  </div>;
}

function ResultContent({ result, selectedTasks, onToggleTask }) {
  const data = result.result;
  if (data.summary) return <div className="result-text"><span className="result-kicker"><FileText size={14} /> SUMMARY</span><p>{data.summary}</p></div>;
  if (data.answer) return <div className="result-text"><span className="result-kicker"><MessageSquareText size={14} /> ANSWER</span><p>{data.answer}</p></div>;
  if (data.keyPoints) return <div className="result-list"><span className="result-kicker"><Sparkles size={14} /> KEY POINTS</span>{data.keyPoints.map((point, index) => <div className="result-bullet" key={point}><span>{String(index + 1).padStart(2, "0")}</span><p>{point}</p></div>)}</div>;
  if (data.actionItems) return <div className="result-list"><span className="result-kicker"><CheckSquare2 size={14} /> ACTION ITEMS</span>{data.actionItems.length ? data.actionItems.map((item, index) => <div className="result-action" key={`${item}-${index}`}><Circle size={15} /><p>{item}</p></div>) : <p className="result-empty-note">No clear action items were found in this context.</p>}</div>;
  if (data.tasks) return <div className="result-list"><span className="result-kicker"><WandSparkles size={14} /> TASK DRAFTS · REVIEW BEFORE SAVING</span>{data.tasks.map((task, index) => <label className={`generated-task ${selectedTasks.includes(index) ? "approved" : ""}`} key={`${task.title}-${index}`}><input type="checkbox" checked={selectedTasks.includes(index)} onChange={() => onToggleTask(index)} /><span className="generated-check">{selectedTasks.includes(index) && <Check size={13} />}</span><span className="generated-task-copy"><strong>{task.title}</strong>{task.description && <small>{task.description}</small>}<span className="generated-task-meta"><span className={`priority-label priority-${task.priority.toLowerCase()}`}><i />{task.priority}</span>{task.dueDate && <span><CalendarDays size={12} /> {formatDate(task.dueDate, { month: "short", day: "numeric" })}</span>}</span></span></label>)}</div>;
  return <p className="result-empty-note">The assistant returned no content.</p>;
}
