import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Root() {
  const { workspaces } = useAuth();
  if (workspaces.length > 0) return <Navigate to={`/w/${workspaces[0].id}`} replace />;
  return <Navigate to="/onboarding" replace />;
}
