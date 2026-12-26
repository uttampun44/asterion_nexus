import { Navigate, Outlet } from "react-router";
import { useAuth } from "@context/AuthProvider";

export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();

  // check if the user is authenticated, if not redirect to login page
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />; // renders Dashboard
}