import { useState } from "react";
import { ArrowRight, BookOpenText, Bot, Boxes, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api.js";
import { Notice } from "../components/Feedback.jsx";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(isRegister ? "register" : "login", values);
      navigate("/", { replace: true });
    } catch (problem) {
      setError(getErrorMessage(problem));
    } finally {
      setBusy(false);
    }
  };

  return <div className="auth-layout">
    <div className="auth-story">
      <Link to="/login" className="brand brand-light"><span className="brand-mark">n</span><span>Nexus<span className="brand-dot">.</span></span></Link>
      <div className="auth-story-content"><span className="story-kicker"><i /> YOUR TEAM'S SHARED MEMORY</span><h1>Good work<br />starts with<br /><em>good context.</em></h1><p>Keep the decisions, documents and next steps that move your team forward, all in one place.</p>
        <div className="story-features"><span><BookOpenText size={17} /> Knowledge that stays findable</span><span><Boxes size={17} /> Projects with shared context</span><span><Bot size={17} /> AI that works from your docs</span></div>
      </div>
      <span className="auth-footer">© 2026 Nexus workspace</span>
    </div>
    <div className="auth-form-side"><div className="auth-form-wrap"><span className="auth-overline">{isRegister ? "GET STARTED" : "WELCOME BACK"}</span><h2>{isRegister ? "Create your account" : "Sign in to Nexus"}</h2><p className="auth-subtitle">{isRegister ? "Set up your personal workspace account." : "Your team's work is right where you left it."}</p>
      <Notice>{error}</Notice>
      <form className="form-stack auth-form" onSubmit={submit}>
        {isRegister && <label className="field"><span>Full name</span><input autoComplete="name" required minLength={2} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="Alex Morgan" /></label>}
        <label className="field"><span>Email address</span><input autoComplete="email" type="email" required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@company.com" /></label>
        <label className="field"><span>Password</span><input autoComplete={isRegister ? "new-password" : "current-password"} type="password" required minLength={isRegister ? 8 : 1} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder={isRegister ? "At least 8 characters" : "Your password"} /></label>
        <button className="button button-primary button-full" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}<ArrowRight size={17} /></button>
      </form>
      <p className="auth-switch">{isRegister ? "Already have an account?" : "New to Nexus?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
      <div className="auth-assurance"><ShieldCheck size={15} /><span>Your workspace is private and secured with encrypted sign-in.</span></div>
    </div></div>
  </div>;
}
