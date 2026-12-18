import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpenText, Boxes, CalendarClock, CheckSquare2, CircleCheck, Clock3, FileText, FolderKanban, Plus, Sparkles, Target, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import api from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeading from "../components/PageHeading.jsx";
import { EmptyState, Loading, Notice } from "../components/Feedback.jsx";
import { formatDate, relativeDate } from "../lib/format.js";

const chartColors = ["#6675e8", "#e2a546", "#43a58d", "#8d72d9"];
const cards = [
  { key: "workspaces", label: "Workspaces", icon: Boxes, tone: "violet" },
  { key: "projects", label: "Active projects", icon: FolderKanban, tone: "blue" },
  { key: "documents", label: "Knowledge docs", icon: BookOpenText, tone: "amber" },
  { key: "tasks", label: "Open tasks", icon: CheckSquare2, tone: "green", value: (counts) => counts.pendingTasks },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/dashboard").then(({ data }) => setDashboard(data.data)).catch((problem) => setError(problem.response?.data?.error?.message || "Could not load your dashboard.")).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Loading workspace overview" />;
  const counts = dashboard?.counts || {};
  const totalForChart = (dashboard?.charts?.taskStatus || []).reduce((sum, item) => sum + item.value, 0);

  return <div className="page-stack">
    <PageHeading eyebrow="YOUR TEAM, IN SYNC" title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${user?.name?.split(" ")[0] || "there"}.`} description="Here’s a clear view of what your team knows and what needs to move next." actions={<Link to="/workspaces" className="button button-secondary"><Plus size={16} /> New workspace</Link>} />
    <Notice>{error}</Notice>
    <div className="metrics-grid">{cards.map(({ key, label, icon: Icon, tone, value }) => <article className="metric-card" key={key}><div className={`metric-icon ${tone}`}><Icon size={19} /></div><span className="metric-label">{label}</span><strong className="metric-value">{value ? value(counts) ?? 0 : counts[key] ?? 0}</strong><span className="metric-foot">Across your team</span></article>)}</div>
    <div className="dashboard-grid">
      <section className="surface chart-panel"><div className="section-heading"><div><span className="eyebrow">DELIVERY PULSE</span><h3>Task progress</h3></div><span className="chart-total"><strong>{totalForChart}</strong> total tasks</span></div>
        {totalForChart ? <div className="chart-layout"><div className="donut-wrap"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={dashboard.charts.taskStatus} dataKey="value" nameKey="name" innerRadius={65} outerRadius={88} paddingAngle={4} stroke="none">{dashboard.charts.taskStatus.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{counts.completedTasks || 0}</strong><span>completed</span></div></div><div className="chart-legend">{dashboard.charts.taskStatus.map((entry, index) => <div key={entry.name}><i style={{ background: chartColors[index % chartColors.length] }} /><span>{entry.name}</span><strong>{entry.value}</strong></div>)}</div></div> : <EmptyState icon={Target} title="No tasks yet">Create a task to see your team's progress here.</EmptyState>}
      </section>
      <section className="surface activity-panel"><div className="section-heading"><div><span className="eyebrow">TEAM MOMENTUM</span><h3>Recent activity</h3></div><span className="subtle-label">Latest updates</span></div>
        {dashboard?.recentActivity?.length ? <div className="activity-list">{dashboard.recentActivity.map((item) => <div className="activity-row" key={item.id}><span className={`activity-dot activity-${item.entityType}`}><ActivityIcon type={item.entityType} /></span><div><p><strong>{item.actor}</strong> {item.action} {item.entityType} <b>{item.label}</b></p><time>{formatDate(item.createdAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time></div></div>)}</div> : <EmptyState icon={Clock3} title="A quiet workspace">New project, document, and task updates will appear here.</EmptyState>}
      </section>
    </div>
    <div className="dashboard-grid dashboard-lower">
      <section className="surface deadlines-panel"><div className="section-heading"><div><span className="eyebrow">COMING UP</span><h3>Upcoming deadlines</h3></div><Link className="text-link" to="/tasks">View tasks <ArrowRight size={14} /></Link></div>
        {dashboard?.upcomingDeadlines?.length ? <div className="deadline-list">{dashboard.upcomingDeadlines.map((task) => <Link to="/tasks" className="deadline-row" key={task._id}><span className="deadline-icon"><CalendarClock size={17} /></span><span className="deadline-main"><strong>{task.title}</strong><small>{task.project?.name || "Workspace task"}{task.assignee?.name ? ` · ${task.assignee.name}` : ""}</small></span><span className="deadline-date"><strong>{relativeDate(task.dueDate)}</strong><small>{formatDate(task.dueDate, { month: "short", day: "numeric" })}</small></span></Link>)}</div> : <EmptyState icon={CircleCheck} title="All clear for now">Add a due date to a task and it will show up here.</EmptyState>}
      </section>
      <section className="surface task-summary-panel"><div className="section-heading"><div><span className="eyebrow">TASK HEALTH</span><h3>At a glance</h3></div><span className="summary-spark"><Sparkles size={17} /></span></div>
        <div className="summary-bar-wrap"><div className="summary-top"><span>Completed</span><strong>{counts.completedTasks || 0} <small>/ {counts.tasks || 0}</small></strong></div><div className="progress-track"><span style={{ width: `${counts.tasks ? Math.round((counts.completedTasks / counts.tasks) * 100) : 0}%` }} /></div><div className="summary-bottom"><span><i className="status-dot dot-open" /> {counts.pendingTasks || 0} still open</span><span>{counts.tasks ? Math.round((counts.completedTasks / counts.tasks) * 100) : 0}%</span></div></div>
        <div className="health-stats"><div><span className="health-icon overdue"><TriangleAlert size={16} /></span><span><small>Overdue</small><strong>{counts.overdueTasks || 0}</strong></span></div><div><span className="health-icon done"><CircleCheck size={16} /></span><span><small>Completed</small><strong>{counts.completedTasks || 0}</strong></span></div></div>
        <Link className="button button-soft button-full" to="/tasks">Open task board <ArrowRight size={15} /></Link>
      </section>
    </div>
    <section className="quick-actions"><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><div><Link to="/documents/new"><FileText size={17} /><span><strong>Write a knowledge doc</strong><small>Capture decisions that matter</small></span><ArrowUpRight size={15} /></Link><Link to="/tasks"><CheckSquare2 size={17} /><span><strong>Plan your next task</strong><small>Turn the next step into a clear owner</small></span><ArrowDownRight size={15} /></Link><Link to="/assistant"><Sparkles size={17} /><span><strong>Ask your AI assistant</strong><small>Work from your team's own context</small></span><ArrowUpRight size={15} /></Link></div></section>
  </div>;
}

function ActivityIcon({ type }) {
  if (type === "document") return <BookOpenText size={14} />;
  if (type === "task") return <CheckSquare2 size={14} />;
  if (type === "workspace") return <Boxes size={14} />;
  return <FolderKanban size={14} />;
}
