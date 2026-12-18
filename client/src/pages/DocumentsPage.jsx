import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenText, FilePlus2, Search } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api.js";
import PageHeading from "../components/PageHeading.jsx";
import { EmptyState, Loading, Notice } from "../components/Feedback.jsx";
import { formatDate, idOf } from "../lib/format.js";

const categories = ["All categories", "General", "Engineering", "Product", "Meeting notes", "Research", "Process"];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [workspaceFilter, setWorkspaceFilter] = useState("");
  const [category, setCategory] = useState("All categories");

  useEffect(() => {
    Promise.all([api.get("/documents"), api.get("/workspaces")]).then(([docs, spaces]) => { setDocuments(docs.data.data); setWorkspaces(spaces.data.data); }).catch((problem) => setError(getErrorMessage(problem))).finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => documents.filter((document) => {
    const queryMatch = `${document.title} ${document.content} ${(document.tags || []).join(" ")}`.toLowerCase().includes(query.toLowerCase());
    const workspaceMatch = !workspaceFilter || idOf(document.workspace) === workspaceFilter;
    const categoryMatch = category === "All categories" || document.category === category;
    return queryMatch && workspaceMatch && categoryMatch;
  }), [documents, query, workspaceFilter, category]);

  if (loading) return <Loading label="Loading knowledge" />;
  return <div className="page-stack">
    <PageHeading eyebrow="KNOWLEDGE THAT COMPOUNDS" title="Knowledge library" description="Keep useful decisions and working notes in reach, linked to the projects that need them." actions={<Link className="button button-primary" to={workspaces.length ? `/documents/new?workspaceId=${workspaceFilter || workspaces[0]._id}` : "/workspaces"}><FilePlus2 size={16} /> Write a document</Link>} />
    <Notice>{error}</Notice>
    <div className="toolbar surface"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, content and tags" /></label><select className="toolbar-select" value={workspaceFilter} onChange={(event) => setWorkspaceFilter(event.target.value)}><option value="">All workspaces</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select><select className="toolbar-select" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select><span className="result-count">{visible.length} docs</span></div>
    {visible.length ? <div className="document-grid">{visible.map((document, index) => <Link className="surface document-card" to={`/documents/${document._id}`} key={document._id}><div className={`document-card-mark dmark-${index % 4}`}><BookOpenText size={18} /></div><div className="document-card-meta"><span className="category-label">{document.category}</span><span>{formatDate(document.updatedAt, { month: "short", day: "numeric" })}</span></div><h3>{document.title}</h3><p>{document.content?.replace(/[#*_`>[\]()]/g, " ").replace(/\s+/g, " ").trim() || "A new document, ready for your team's ideas."}</p><div className="document-card-footer"><span>{document.project?.name || workspaces.find((space) => space._id === idOf(document.workspace))?.name || "Workspace"}</span><ArrowRight size={15} /></div></Link>)}</div> : documents.length ? <EmptyState icon={BookOpenText} title="No matching documents">Try a different search or category.</EmptyState> : <EmptyState icon={BookOpenText} title="Your knowledge base starts here" action={<Link to={workspaces.length ? `/documents/new?workspaceId=${workspaces[0]._id}` : "/workspaces"} className="button button-primary"><FilePlus2 size={15} /> Create a document</Link>}>Capture a decision, a useful process or the notes your future self will need.</EmptyState>}
  </div>;
}
