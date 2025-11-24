import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import ModernDropdown from "../components/ModernDropdown";
import "./Signup.css";

const Signup = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    FirstName: "",
    LastName: "",
    email: "",
    password: "",
    department_id: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [departments, setDepartments] = useState([]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    // Fetch departments from backend
    const fetchDepartments = async () => {
      try {
        const res = await fetch(
          `${process.env.REACT_APP_BASE_URL}api/auth/departments`
        );
        const data = await res.json();
        setDepartments(Array.isArray(data) ? data : []);
      } catch (err) {
        setDepartments([]);
      }
    };
    fetchDepartments();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.FirstName || !form.LastName || !form.email || !form.password) {
      setError("Please fill all required fields.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}api/auth/register`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (res.ok) {
        setSuccess("Account created. You can now sign in.");
        setTimeout(() => navigate("/"), 1200);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-wrapper">
      <div className="signup-card">
        <h2 className="signup-title">Create an account</h2>
        <p className="signup-sub">Sign up to continue</p>
        {error && <div className="signup-alert signup-error">{error}</div>}
        {success && (
          <div className="signup-alert signup-success">{success}</div>
        )}
        <form onSubmit={submit} className="signup-form">
          <div className="signup-field">
            <label>First name</label>
            <input
              name="FirstName"
              onChange={update}
              value={form.FirstName}
              placeholder="First name"
              className="modern-input"
            />
          </div>
          <div className="signup-field">
            <label>Last name</label>
            <input
              name="LastName"
              onChange={update}
              value={form.LastName}
              placeholder="Last name"
              className="modern-input"
            />
          </div>
          <div className="signup-field">
            <label>Email</label>
            <input
              type="email"
              name="email"
              onChange={update}
              value={form.email}
              placeholder="you@company.com"
              className="modern-input"
            />
          </div>
          <div className="signup-field">
            <label>Password</label>
            <input
              type="password"
              name="password"
              onChange={update}
              value={form.password}
              placeholder="********"
              className="modern-input"
            />
          </div>
          <div className="signup-field">
            <label>Department (optional)</label>
            <ModernDropdown
              name="department_id"
              options={departments}
              value={form.department_id}
              onChange={update}
              placeholder="Select Department"
              className="modern-input"
            />
          </div>
          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? "Signing..." : "Sign Up"}
          </button>
        </form>
        <div className="signup-footer">
          Already have an account?{" "}
          <Link to="/" style={{ color: "#2563eb", textDecoration: "none" }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Signup;
