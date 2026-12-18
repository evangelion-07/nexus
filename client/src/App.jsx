import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import AppShell from "./components/AppShell.jsx";
import { Loading } from "./components/Feedback.jsx";

const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const WorkspacePage = lazy(() => import("./pages/WorkspacePage.jsx"));
const WorkspaceDetailPage = lazy(() => import("./pages/WorkspaceDetailPage.jsx"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage.jsx"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage.jsx"));
const DocumentsPage = lazy(() => import("./pages/DocumentsPage.jsx"));
const DocumentEditorPage = lazy(() => import("./pages/DocumentEditorPage.jsx"));
const TasksPage = lazy(() => import("./pages/TasksPage.jsx"));
const AssistantPage = lazy(() => import("./pages/AssistantPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));

function PageLoader({ children }) {
  return <Suspense fallback={<Loading label="Opening page" />}>{children}</Suspense>;
}

function Protected({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { token } = useAuth();
  return token ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<PageLoader><GuestOnly><AuthPage mode="login" /></GuestOnly></PageLoader>} />
    <Route path="/register" element={<PageLoader><GuestOnly><AuthPage mode="register" /></GuestOnly></PageLoader>} />
    <Route path="/" element={<Protected><AppShell /></Protected>}>
      <Route index element={<PageLoader><DashboardPage /></PageLoader>} />
      <Route path="workspaces" element={<PageLoader><WorkspacePage /></PageLoader>} />
      <Route path="workspaces/:id" element={<PageLoader><WorkspaceDetailPage /></PageLoader>} />
      <Route path="projects" element={<PageLoader><ProjectsPage /></PageLoader>} />
      <Route path="projects/:id" element={<PageLoader><ProjectDetailPage /></PageLoader>} />
      <Route path="documents" element={<PageLoader><DocumentsPage /></PageLoader>} />
      <Route path="documents/new" element={<PageLoader><DocumentEditorPage /></PageLoader>} />
      <Route path="documents/:id" element={<PageLoader><DocumentEditorPage /></PageLoader>} />
      <Route path="tasks" element={<PageLoader><TasksPage /></PageLoader>} />
      <Route path="assistant" element={<PageLoader><AssistantPage /></PageLoader>} />
      <Route path="profile" element={<PageLoader><ProfilePage /></PageLoader>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
