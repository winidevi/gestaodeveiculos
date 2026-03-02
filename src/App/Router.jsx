import { createBrowserRouter } from "react-router-dom";
import Login from "../pages/Login.jsx";
import Vehicles from "../pages/Vehicles.jsx";
import VehicleDetails from "../pages/VehicleDetails.jsx";
import WeeklyReport from "../pages/WeeklyReport.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import Dashboard from "../pages/Dashboard.jsx";

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },

  {
    path: "/",
    element: (
      <ProtectedRoute>
        <Vehicles />
      </ProtectedRoute>
    ),
  },

  {
    path: "/veiculos/:id",
    element: (
      <ProtectedRoute>
        <VehicleDetails />
      </ProtectedRoute>
    ),
  },

  {
    path: "/relatorio",
    element: (
      <ProtectedRoute>
        <WeeklyReport />
      </ProtectedRoute>
    ),
  },

  {
  path: "/dashboard",
  element: (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  ),
},
]);