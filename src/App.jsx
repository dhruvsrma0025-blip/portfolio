import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { PortfolioProvider } from "./context/PortfolioContext";
import { ToastProvider } from "./admin/components/Toast";
import { PageLoader } from "./admin/components/Loader";
import RequireAuth from "./admin/RequireAuth";
import PortfolioPage from "./pages/PortfolioPage";
import BlogPage from "./pages/BlogPage";
import BlogPostPage from "./pages/BlogPostPage";

// Admin area is code-split so the public page loads a smaller initial bundle.
const AdminLayout = lazy(() => import("./admin/layout/AdminLayout"));
const LoginPage = lazy(() => import("./admin/pages/Login"));
const Dashboard = lazy(() => import("./admin/pages/Dashboard"));
const AboutAdmin = lazy(() => import("./admin/pages/AboutAdmin"));
const SkillsAdmin = lazy(() => import("./admin/pages/SkillsAdmin"));
const EducationAdmin = lazy(() => import("./admin/pages/EducationAdmin"));
const ProjectsAdmin = lazy(() => import("./admin/pages/ProjectsAdmin"));
const BlogsAdmin = lazy(() => import("./admin/pages/BlogsAdmin"));
const BlogEditor = lazy(() => import("./admin/pages/BlogEditor"));
const MessagesAdmin = lazy(() => import("./admin/pages/MessagesAdmin"));
const ContentAdmin = lazy(() => import("./admin/pages/ContentAdmin"));
const SettingsAdmin = lazy(() => import("./admin/pages/SettingsAdmin"));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route
              path="/"
              element={
                <PortfolioProvider>
                  <PortfolioPage />
                </PortfolioProvider>
              }
            />

            <Route
              path="/blog"
              element={
                <PortfolioProvider>
                  <BlogPage />
                </PortfolioProvider>
              }
            />

            <Route
              path="/blog/:slug"
              element={
                <PortfolioProvider>
                  <BlogPostPage />
                </PortfolioProvider>
              }
            />

            <Route path="/admin/login" element={<LoginPage />} />

            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <AdminLayout />
                </RequireAuth>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="about" element={<AboutAdmin />} />
              <Route path="skills" element={<SkillsAdmin />} />
              <Route path="education" element={<EducationAdmin />} />
              <Route path="projects" element={<ProjectsAdmin />} />
              <Route path="blogs" element={<BlogsAdmin />} />
              <Route path="blogs/new" element={<BlogEditor />} />
              <Route path="blogs/:id" element={<BlogEditor />} />
              <Route path="messages" element={<MessagesAdmin />} />
              <Route path="content" element={<ContentAdmin />} />
              <Route path="settings" element={<SettingsAdmin />} />
            </Route>

            <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
