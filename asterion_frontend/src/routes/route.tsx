
import Dashboard from "@/page/dashboard/dashboard";
import Login from "@/page/login/login";
import Signup from "@/page/signup/signup";
import { createBrowserRouter } from "react-router";
import ProtectedRoute from "./protectRoutes";
import Permission from "@/page/permissions/permission";
import Users from "@/page/users/users";
import SpecialRequest from "@/page/special-request/specialrequest";
import Reservations from "@/page/reservations/reservations";
import ReviewQueue from "@/page/review-queue/review-queue";
import AuditLog from "@/page/audit-log/audit-log";
import KnowledgeLibrary from "@/page/knowledge-library/knowledge-library";
import ProjectMembers from "@/page/project-members/project-members";
import Inspections from "@/page/inspections/inspections";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Login />
  },
  {
    path: "/signup",
    element: <Signup />
  },
  {
    path: "/dashboard",
    element: <ProtectedRoute />,
    children: [
      {index: true, element: <Dashboard />},
      {path: "special-request", element: <SpecialRequest />},
      {path: "reservations", element: <Reservations />},
      {path: "review", element: <ReviewQueue />},
      {path: "audit-log", element: <AuditLog />},
      {path: "knowledge-library", element: <KnowledgeLibrary />},
      {path: "project-members", element: <ProjectMembers />},
      {path: "inspections", element: <Inspections />},
      {path: "permissions", element: <Permission /> },
      {path: "users", element: <Users /> },
    ]
  }
]);