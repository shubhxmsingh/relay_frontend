import React, { useState, useEffect } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MyTask from './pages/MyTask';
import Dashboard from './pages/Dashboard';
import Summarize from './pages/Summarize';
import Login from './Login';
import Task from './pages/Task';
import Groups from './pages/Groups';
import Project from './pages/Project';
import CreateUser from './pages/CreateUser';
import MyProfile from './pages/MyProfile';
import GoogleCallback from './components/GoogleCallback';
import NotFound404 from './pages/NotFound404';

// Simple auth check using localStorage
const isAuthenticated = () => {
  return localStorage.getItem('isLoggedIn') === 'true';
};

// Wrapper for protected routes
function PrivateRoute({ children }) {
  const location = useLocation();
  return isAuthenticated() ? (
    children
  ) : (
    <Navigate to="/" state={{ from: location }} replace />
  );
}

function App() {
  // Listen for login state changes
  const [loggedIn, setLoggedIn] = useState(isAuthenticated());

  useEffect(() => {
    const onStorage = () => setLoggedIn(isAuthenticated());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginWrapper setLoggedIn={setLoggedIn} />} />
        <Route path="/google-callback" element={<GoogleCallback setLoggedIn={setLoggedIn} />} />
        <Route path="/mytask" element={
          <PrivateRoute>
            <MyTask />
          </PrivateRoute>
        } />
        <Route path="/dashboard" element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        } />
        <Route path="/summarize" element={
          <PrivateRoute>
            <Summarize />
          </PrivateRoute>
        } />
        <Route path="/task" element={
          <PrivateRoute>
            <Task />
          </PrivateRoute>
        } />
        <Route path="/groups" element={
          <PrivateRoute>
            <Groups />
          </PrivateRoute>
        } />
        <Route path="/project" element={
          <PrivateRoute>
            <Project />
          </PrivateRoute>
        } />
        <Route path="/create-user" element={<CreateUser />} />
        <Route path="/myprofile" element={<MyProfile />} />
        <Route path="*" element={<NotFound404 />} />
      </Routes>
      
    </Router>
  );
}

// Wrap Login to set login state and redirect
function LoginWrapper({ setLoggedIn }) {
  const location = useLocation();
  const from = location.state?.from?.pathname || '/mytask';

  const handleLogin = () => {
    localStorage.setItem('isLoggedIn', 'true');
    setLoggedIn(true);
    sessionStorage.setItem('justLoggedIn', 'true');
    window.location.replace(from);
  };

  return <Login onLogin={handleLogin} />;
}

export default App;
