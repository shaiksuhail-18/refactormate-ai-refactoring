import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { PreferencesProvider } from "./context/PreferencesContext";
import { DashboardPage } from "./pages/DashboardPage";
import { AnalyzerPage } from "./pages/AnalyzerPage";
import { WorkspacePage } from "./pages/WorkspacePage";
import { ComparePage } from "./pages/ComparePage";
import { HistoryPage } from "./pages/HistoryPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { DocsPage } from "./pages/DocsPage";

export default function App() {
  return (
    <PreferencesProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/analyzer" element={<AnalyzerPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/workspace/:sessionId" element={<WorkspacePage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:sessionId" element={<ComparePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PreferencesProvider>
  );
}
