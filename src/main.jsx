import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App/App.jsx";
import "./index.css";
import { AuthProvider } from "./context/Authcontext.jsx";
import { VehiclesProvider } from "./context/VehiclesContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <VehiclesProvider>
        <App />
      </VehiclesProvider>
    </AuthProvider>
  </React.StrictMode>
);