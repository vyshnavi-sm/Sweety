import type { ReactNode } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import ReadingHistory from "./pages/ReadingHistory";

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RedirectIfAuth({ children }: { children: ReactNode }) {
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function HomeRedirect() {
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  return <Navigate to={isAuthenticated ? "/dashboard" : "/signup"} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<HomeRedirect />}
        />

        <Route
          path="/signup"
          element={
            <RedirectIfAuth>
              <Signup />
            </RedirectIfAuth>
          }
        />

        <Route
          path="/login"
          element={
            <RedirectIfAuth>
              <Login />
            </RedirectIfAuth>
          }
        />

        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />

        <Route
          path="/reports"
          element={
            <RequireAuth>
              <Reports />
            </RequireAuth>
          }
        />

        <Route
          path="/history"
          element={
            <RequireAuth>
              <ReadingHistory />
            </RequireAuth>
          }
        />

        <Route
          path="*"
          element={<HomeRedirect />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
