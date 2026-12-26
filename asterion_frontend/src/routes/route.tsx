
import Dashboard from "@/page/dashboard/dashboard";
import Login from "@/page/login/login";
import Signup from "@/page/signup/signup";
import { createBrowserRouter } from "react-router";
import ProtectedRoute from "./protectRoutes";
import Permission from "@/page/permissions/permission";
import Users from "@/page/users/users";
import SpecialRequest from "@/page/special-request/specialrequest";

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
      {path: "permissions", element: <Permission /> },
      {path: "users", element: <Users /> },
    ]
  }
]);