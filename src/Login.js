import React, { useState, useEffect } from "react";
import { usePostHog } from '@posthog/react'

import "./Login.css";
import relayLogo from "./assets/relay.png";
import illustration from "./assets/illustration.png";
import { useNavigate, Link } from "react-router-dom";
import ForgotPasswordModal from "./components/ForgotPasswordModal";
import ResetPasswordModal from "./components/ResetPasswordModal";
import getApiUrl from "./utils/api";

const Login = ({ onLogin }) => {
  const ALLOWED_DOMAINS = ["limeroad.com", "vmart.co.in", "vmartretail.com"];
  const getEmailDomain = (val) =>
    String(val || "")
      .toLowerCase()
      .split("@")[1] || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0);
  const navigate = useNavigate();
  const posthog = usePostHog()

  // Load saved email and remember me preference on component mount
  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    const savedRemember = localStorage.getItem("rememberMe") === "true";

    if (savedEmail && savedRemember) {
      setEmail(savedEmail);
      setRemember(true);
    }
  }, []);

  // Save email when remember me is checked and email changes
  useEffect(() => {
    if (remember && email) {
      localStorage.setItem("rememberedEmail", email);
    }
  }, [email, remember]);

  // Dynamic features and thoughts about the app
  const appFeatures = [
    {
      title: "Streamline Your Workflow",
      description:
        "Manage tasks, collaborate with teams, and boost productivity with the intuitive RELAY platform.",
      icon: "⚡",
    },
    {
      title: "Real-time Collaboration",
      description:
        "Work together seamlessly with live updates, instant notifications, and team communication tools.",
      icon: "🤝",
    },
    {
      title: "Smart Task Management",
      description:
        "Organize tasks with priorities, deadlines, and status tracking for better project visibility.",
      icon: "📋",
    },
    {
      title: "Google Integration",
      description:
        "Sync tasks with Google Calendar and Tasks automatically. Stay organized across all platforms.",
      icon: "🔗",
    },
    {
      title: "Analytics & Insights",
      description:
        "Track progress, identify bottlenecks, and make data-driven decisions with comprehensive reports.",
      icon: "📊",
    },
    {
      title: "Secure & Reliable",
      description:
        "Enterprise-grade security with role-based access control and data protection measures.",
      icon: "🔒",
    },
    {
      title: "Customizable Workflows",
      description:
        "Adapt the platform to your team's unique processes with customizable fields and automation.",
      icon: "⚙️",
    },
  ];

  // Auto-rotate features every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeatureIndex(
        (prevIndex) => (prevIndex + 1) % appFeatures.length
      );
    }, 4000);

    return () => clearInterval(interval);
  }, [appFeatures.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setToken("");
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    posthog.capture('email_login_attempt', {
      email: email,
    });

    // Client-side domain allowlist check for instant UX
    const domain = getEmailDomain(email);
    if (!ALLOWED_DOMAINS.includes(domain)) {
      posthog.capture('email_login_failed', { email, provider: 'email', reason: 'wrong email domain.' })
      setError(
        "This email domain isn't allowed. Please use your corporate email (limeroad.com, vmart.co.in, vmartretail.com)."
      );
      return;
    }
    setLoading(true);

    // Add a timeout to the login request
    const controller = new AbortController();

    try {
      const response = await fetch(getApiUrl("api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
        credentials: "include",
        signal: controller.signal,
      });

      const fallbackStream = response.clone();
      let parsedJson = null;
      let rawText = "";
      let hasJson = false;

      try {
        parsedJson = await response.json();
        hasJson = true;
      } catch (jsonErr) {
        try {
          rawText = await fallbackStream.text();
        } catch (textErr) {
          rawText = "";
        }
      }

      if (response.ok) {
        setError("");
        posthog.capture("user_logged_in", {
          method: 'google_auth',
          email: email
        });

        if (hasJson && parsedJson && parsedJson.user) {
          const userDetails = parsedJson.user;

          posthog.identify(userDetails?.userId, {
            email: userDetails?.email,
            departmentId: userDetails?.departmentId,
            departmentName: userDetails?.departmentName,
          });

          localStorage.setItem("user", JSON.stringify(userDetails));
        }

        if (!remember) {
          localStorage.removeItem("rememberMe");
          localStorage.removeItem("rememberedEmail");
        }

        if (onLogin) {
          onLogin();
        } else {
          navigate("/mytask");
        }
      } else {
        if (response.status === 403) {
          setError(
            "This email domain isn't allowed. Please use your corporate email (limeroad.com, vmart.co.in, vmartretail.com)."
          );
        } else {
          const message =
            hasJson && parsedJson && parsedJson.message
              ? parsedJson.message
              : rawText
                ? rawText.slice(0, 160)
                : "Login failed";
          setError(message);
        }
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.log("Login fetch error:", err);

      posthog.capture("email_login_failed", {
        email: email,
        provider: 'email',
        reason: err.message
      });

      // Show appropriate error message
      if (err.name === "AbortError") {
        setError("Request timed out - please try again");
      } else {
        setError("Network error - please try again");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError("");
    try {
      posthog?.capture('google_auth_attempt', { provider: 'google' });
      const response = await fetch(getApiUrl("api/auth/google/auth"));
      const data = await response.json();
      if (response.ok) {
        // Redirect to Google OAuth
        window.location.href = data.authUrl;
      } else {
        setError("Failed to initiate Google login");
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmitted = (email) => {
    setResetEmail(email);
    setShowForgotModal(false);
    setShowResetModal(true);
  };

  return (
    <div className="modern-login-container">
      <div className="login-left-panel">
        <div className="login-content">
          <div className="logo-section">
            <img src={relayLogo} alt="RELAY logo" className="modern-logo" />
            <h1 className="modern-title">Welcome Back</h1>
            <p className="modern-subtitle">Sign in to your account</p>
          </div>

          <form className="modern-login-form" onSubmit={handleSubmit}>
            {error && (
              <div className="modern-error">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
                    <circle cx="12" cy="12" r="10" fill="#fee2e2" />
                    <path
                      d="M12 7v6"
                      stroke="#dc2626"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle cx="12" cy="16" r="1.2" fill="#dc2626" />
                  </svg>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  const newEmail = e.target.value;
                  setEmail(newEmail);
                }}
                autoComplete="username"
                placeholder="Enter your email"
                className="modern-input"
              />
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="modern-input"
              />
            </div>

            <div className="form-options">
              <label className="checkbox-container">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={() => {
                    const newRemember = !remember;
                    setRemember(newRemember);
                    // If unchecking, clear saved data immediately
                    if (!newRemember) {
                      localStorage.removeItem("rememberMe");
                      localStorage.removeItem("rememberedEmail");
                    } else {
                      localStorage.setItem("rememberMe", "true");
                      if (email) {
                        localStorage.setItem("rememberedEmail", email);
                      }
                    }
                  }}
                  className="modern-checkbox"
                />
                <span className="checkmark"></span>
                Remember me
              </label>
              <button
                type="button"
                className="forgot-password-btn"
                onClick={() => setShowForgotModal(true)}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? (
                <span className="loading-spinner">
                  <svg className="spinner" viewBox="0 0 24 24">
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      strokeDasharray="31.416"
                      strokeDashoffset="31.416"
                    >
                      <animate
                        attributeName="stroke-dasharray"
                        dur="2s"
                        values="0 31.416;15.708 15.708;0 31.416"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="stroke-dashoffset"
                        dur="2s"
                        values="0;-15.708;-31.416"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </svg>
                  Signing in...
                </span>
              ) : (
                "Sign In"
              )}
            </button>

            <div style={{ marginTop: 10, fontSize: 14, textAlign: "center" }}>
              Don't have an account?{" "}
              <Link
                to="/signup"
                style={{
                  color: "#2563eb",
                  textDecoration: "none",
                  fontWeight: 600,
                }}
              >
                Create one
              </Link>
            </div>

            <div className="divider">
              <span>or continue with</span>
            </div>

            <button
              type="button"
              className="google-btn"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
            >
              {googleLoading ? (
                <span className="loading-spinner">
                  <svg
                    className="v-loader-svg v-loader-animate"
                    width="24"
                    height="24"
                    viewBox="0 0 120 120"
                  >
                    <defs>
                      <linearGradient
                        id="v-gradient"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#e30613" stopOpacity="1" />
                        <stop
                          offset="50%"
                          stopColor="#ff4757"
                          stopOpacity="1"
                        />
                        <stop
                          offset="100%"
                          stopColor="#e30613"
                          stopOpacity="1"
                        />
                      </linearGradient>
                      <filter
                        id="v-glow"
                        x="-30%"
                        y="-30%"
                        width="160%"
                        height="160%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="0"
                          stdDeviation="2"
                          floodColor="#e30613"
                          floodOpacity="0.3"
                        />
                      </filter>
                    </defs>
                    <g className="v-loader-glow">
                      <path
                        className="v-loader-path"
                        d="M 35 40 L 60 80 L 85 40"
                        fill="none"
                        strokeWidth="8"
                        strokeLinecap="round"
                        filter="url(#v-glow)"
                      />
                    </g>
                  </svg>
                </span>
              ) : (
                <>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    className="google-icon"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="login-right-panel">
        <div className="illustration-container">
          <img
            src={illustration}
            alt="Task Management"
            className="modern-illustration"
          />
          <div className="illustration-overlay">
            <div className="feature-icon">
              {appFeatures[currentFeatureIndex].icon}
            </div>
            <h2 className="feature-title">
              {appFeatures[currentFeatureIndex].title}
            </h2>
            <p className="feature-description">
              {appFeatures[currentFeatureIndex].description}
            </p>
            <div className="feature-indicators">
              {appFeatures.map((_, index) => (
                <div
                  key={index}
                  className={`indicator ${index === currentFeatureIndex ? "active" : ""
                    }`}
                  onClick={() => setCurrentFeatureIndex(index)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        show={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        onEmailSubmitted={handleEmailSubmitted}
      />
      <ResetPasswordModal
        show={showResetModal}
        email={resetEmail}
        onClose={() => setShowResetModal(false)}
      />
      {/* Footer */}
      <div className="login-footer">
        <div className="footer-content">
          <span className="footer-copyright">
            © {new Date().getFullYear()} RELAY Taskboard
          </span>
          <div className="footer-links">
            <a href="/privacy" className="footer-link">
              Privacy Policy
            </a>
            <a href="/terms" className="footer-link">
              Terms of Service
            </a>
            <a href="/support" className="footer-link">
              Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
