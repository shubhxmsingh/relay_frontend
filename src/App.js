import React, { useState, useEffect } from "react";
import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import MyTask from "./pages/MyTask";
import Dashboard from "./pages/Dashboard";
import Summarize from "./pages/Summarize";
import Login from "./Login";
import Task from "./pages/Task";
import Groups from "./pages/Groups";
import Project from "./pages/Project";
import CreateUser from "./pages/CreateUser";
import MyProfile from "./pages/MyProfile";
import GoogleCallback from "./components/GoogleCallback";
import YesNo from "./pages/YesNo";
import NotFound404 from "./pages/NotFound404";

// Auth check using /me endpoint and cookie
const isAuthenticated = async () => {
  try {
    const res = await fetch(`${process.env.REACT_APP_BASE_URL}api/auth/me`, {
      credentials: "include",
    });
    if (!res.ok) return false;
    const data = await res.json();
    return !!data.user;
  } catch {
    return false;
  }
};

// Wrapper for protected routes
function PrivateRoute({ children }) {
  const location = useLocation();
  const [auth, setAuth] = React.useState(null);
  React.useEffect(() => {
    isAuthenticated().then(setAuth);
  }, []);
  if (auth === null) return null; // or a loading spinner
  return auth ? (
    children
  ) : (
    <Navigate to="/" state={{ from: location }} replace />
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    isAuthenticated().then(setLoggedIn);
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginWrapper setLoggedIn={setLoggedIn} />} />
        <Route
          path="/google-callback"
          element={<GoogleCallback setLoggedIn={setLoggedIn} />}
        />
        <Route
          path="/mytask"
          element={
            <PrivateRoute>
              <MyTask />
            </PrivateRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/summarize"
          element={
            <PrivateRoute>
              <Summarize />
            </PrivateRoute>
          }
        />
        <Route
          path="/task"
          element={
            <PrivateRoute>
              <Task />
            </PrivateRoute>
          }
        />
        <Route
          path="/groups"
          element={
            <PrivateRoute>
              <Groups />
            </PrivateRoute>
          }
        />
        <Route
          path="/project"
          element={
            <PrivateRoute>
              <Project />
            </PrivateRoute>
          }
        />
        <Route
          path="/yesno"
          element={
            <PrivateRoute>
              <YesNo />
            </PrivateRoute>
          }
        />
        <Route path="/create-user" element={<CreateUser />} />
        <Route path="/myprofile" element={<MyProfile />} />
        <Route path="*" element={<NotFound404 />} />
      </Routes>
    </Router>
  );
}

function LoginWrapper({ setLoggedIn }) {
  const location = useLocation();
  const from = location.state?.from?.pathname || "/mytask";

  const handleLogin = async (email, password) => {
    const res = await fetch(`${process.env.REACT_APP_BASE_URL}api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      setLoggedIn(true);
      window.location.replace(from);
    }
  };

  return <Login onLogin={handleLogin} />;
}

export default App;
