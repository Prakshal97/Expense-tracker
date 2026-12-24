import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { token, ready } = useAuth();
  if (!ready) return <SplashLoader />;
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function SplashLoader() {
  return (
    <div className="min-h-full flex items-center justify-center bg-bg">
      <div className="w-8 h-8 border-2 border-border border-t-accent rounded-full animate-spin" />
    </div>
  );
}
