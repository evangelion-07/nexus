import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Activity, BookOpenText, Bot, Boxes, CheckSquare2, ChevronDown, CircleUserRound, LayoutDashboard, LogOut, Settings2 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/workspaces", label: "Workspaces", icon: Boxes },
  { to: "/projects", label: "Projects", icon: Activity },
  { to: "/documents", label: "Knowledge", icon: BookOpenText },
  { to: "/tasks", label: "Tasks", icon: CheckSquare2 },
  { to: "/assistant", label: "AI assistant", icon: Bot, special: true },
];

const titles = {
  "/": "Overview",
  "/workspaces": "Workspaces",
  "/projects": "Projects",
  "/documents": "Knowledge library",
  "/tasks": "Tasks",
  "/assistant": "AI assistant",
  "/profile": "Your profile",
};

export default function AppShell() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const title = titles[location.pathname] || (location.pathname.startsWith("/workspaces/") ? "Workspace" : location.pathname.startsWith("/projects/") ? "Project details" : "Document editor");
  const initials = (user?.name || "N").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand"><span className="brand-mark">n</span><span>Nexus<span className="brand-dot">.</span></span></NavLink>
      <Link to="/workspaces" className="workspace-switcher"><span className="switcher-icon"><Boxes size={17} /></span><span><strong>Team workspace</strong><small>Knowledge hub</small></span><ChevronDown size={15} /></Link>
      <span className="nav-caption">WORKSPACE</span>
      <nav className="primary-nav" aria-label="Main navigation">
        {navigation.map(({ to, label, icon: Icon, end, special }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""} ${special ? "nav-ai" : ""}`}>
          <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{special && <span className="new-pill">AI</span>}
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <span className="nav-caption">ACCOUNT</span>
        <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Settings2 size={18} /><span>Settings</span></NavLink>
        <div className="sidebar-profile">
          <div className="avatar">{initials}</div><div className="profile-identity"><strong>{user?.name || "Your account"}</strong><small>{user?.email}</small></div>
          <button className="icon-button logout-button" onClick={signOut} title="Log out" aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="topbar-title"><span className="eyebrow">NEXUS WORKSPACE</span><h1>{title}</h1></div><div className="topbar-right"><span className="live-indicator"><i /> All changes saved</span><NavLink to="/profile" className="topbar-user"><span className="avatar avatar-small">{initials}</span><span>{user?.name?.split(" ")[0] || "Account"}</span><CircleUserRound size={14} /></NavLink></div></header>
      <main className="page-content"><Outlet /></main>
      <footer className="app-footer"><span>Nexus</span><span>Team knowledge, connected.</span></footer>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navigation.slice(0, 5).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? "mobile-active" : ""}><Icon size={19} /><span>{label}</span></NavLink>)}
    </nav>
  </div>;
}
