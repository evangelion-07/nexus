import { useState } from "react";
import { Check, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeading from "../components/PageHeading.jsx";
import { Notice } from "../components/Feedback.jsx";

export default function ProfilePage() {
  const { user, updateUser, signOut } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try { await updateUser({ name }); setSuccess("Your profile has been updated."); }
    catch (problem) { setError(getErrorMessage(problem)); }
    finally { setBusy(false); }
  };
  const logout = () => { signOut(); navigate("/login", { replace: true }); };
  const initials = (user?.name || "U").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return <div className="page-stack">
    <PageHeading eyebrow="YOUR ACCOUNT" title="Profile & settings" description="Manage the details your teammates see in Nexus." />
    <Notice>{error}</Notice><Notice kind="success">{success}</Notice>
    <div className="profile-layout"><section className="surface profile-card"><div className="profile-card-heading"><span className="profile-large-avatar">{initials}</span><div><h3>{user?.name}</h3><p>{user?.email}</p></div></div><form className="form-stack profile-form" onSubmit={save}><label className="field"><span>Full name</span><input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="field"><span>Email address</span><div className="input-with-icon"><Mail size={16} /><input type="email" value={user?.email || ""} disabled /></div><small className="field-hint">Email is used for sign-in and cannot be changed here.</small></label><div className="form-actions"><span className="profile-secure"><ShieldCheck size={15} /> Password protected</span><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : <><Check size={15} /> Save profile</>}</button></div></form></section>
      <aside className="surface profile-side-card"><span className="eyebrow">ACCOUNT SECURITY</span><div className="security-row"><span><ShieldCheck size={18} /></span><div><strong>Protected sign-in</strong><small>Your account uses a securely hashed password and expiring access token.</small></div></div><div className="security-row"><span><UserRound size={18} /></span><div><strong>Workspace access</strong><small>Access to team data is checked on the server for every request.</small></div></div><button className="button button-secondary button-full profile-logout" onClick={logout}><LogOut size={15} /> Sign out of Nexus</button></aside>
    </div>
  </div>;
}
