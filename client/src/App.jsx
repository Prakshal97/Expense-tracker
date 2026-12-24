import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { WorkspaceProvider } from "./context/WorkspaceContext";
import AppShell from "./components/AppShell";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Onboarding from "./pages/Onboarding";
import Root from "./pages/Root";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Founders from "./pages/Founders";
import ExitSnapshot from "./pages/ExitSnapshot";
import Settings from "./pages/Settings";

function WorkspaceLayout() {
  return (
    <WorkspaceProvider>
      <AppShell />
    </WorkspaceProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Root />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/w/:workspaceId" element={<WorkspaceLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="founders" element={<Founders />} />
          <Route path="exit" element={<ExitSnapshot />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<Root />} />
    </Routes>
  );
}
