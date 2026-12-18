import { useState } from "react";

const defaultValues = { name: "", description: "", status: "Active", workspaceId: "" };

export default function ProjectForm({ workspaces, initial = defaultValues, onSubmit, onCancel, busy = false }) {
  const [values, setValues] = useState(() => ({ ...defaultValues, ...initial }));
  return <form className="form-stack" onSubmit={(event) => { event.preventDefault(); onSubmit(values); }}>
    {!initial.workspaceId && <label className="field"><span>Workspace</span><select required value={values.workspaceId} onChange={(event) => setValues({ ...values, workspaceId: event.target.value })}><option value="">Choose a workspace</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name}</option>)}</select></label>}
    <label className="field"><span>Project name</span><input required minLength={2} maxLength={120} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="e.g. Product launch" /></label>
    <label className="field"><span>Description</span><textarea rows={3} maxLength={3000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} placeholder="What is this project about?" /></label>
    <label className="field"><span>Status</span><select value={values.status} onChange={(event) => setValues({ ...values, status: event.target.value })}><option>Planning</option><option>Active</option><option>On Hold</option><option>Completed</option></select></label>
    <div className="form-actions"><button type="button" className="button button-secondary" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save project"}</button></div>
  </form>;
}
