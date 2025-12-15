import React, { useState, useRef, useEffect } from "react";
import "./Sidebar.css";
import relayLogo from "../assets/relay.png";
import {
  FaThLarge,
  FaRegFileAlt,
  FaTasks,
  FaFolderOpen,
  FaProjectDiagram,
  FaUsers,
  FaUserShield,
  FaBars,
} from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import { gsap } from "gsap";
import ChangePasswordModal from "./ChangePasswordModal";
import getApiUrl from "../utils/api";
import { usePostHog } from "posthog-js/react";

const sidebarLinks = [
  { icon: <FaThLarge />, label: "Dashboard" },
  { icon: <FaRegFileAlt />, label: "Summarize" },
  { icon: <FaTasks />, label: "My Task" },
  { icon: <FaFolderOpen />, label: "Deputed Task" },
  { icon: <FaProjectDiagram />, label: "Project" },
  { icon: <FaUsers />, label: "Groups" },
  { icon: <FaUserShield />, label: "Roles" },
  { icon: <FaRegFileAlt />, label: "Daily Checklist" },
];

const getLinkPath = (label) => {
  switch (label) {
    case "Dashboard":
      return "/dashboard";
    case "Summarize":
      return "/summarize";
    case "My Task":
      return "/mytask";
    case "Deputed Task":
      return "/task";
    case "Groups":
      return "/groups";
    case "Project":
      return "/project";
    case "Roles":
      return "/roles";
    case "Daily Checklist":
      return "/yesno";
    default:
      return "";
  }
};

const Sidebar = ({ sidebarOpen, setSidebarOpen, isMobile }) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [dailyChecklistSubmenuOpen, setDailyChecklistSubmenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const dropdownRef = useRef(null);
  const dailyChecklistDropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState({});
  const [showChangePassword, setShowChangePassword] = useState(false);

  const posthog = usePostHog();

  useEffect(() => {
    fetch(getApiUrl("api/auth/me"), {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          const userDetails = data.user;
          setUser(userDetails);

          posthog.identify(userDetails?.userId, {
            email: userDetails?.email,
            departmentId: userDetails?.department_id,
          })
        }
      })
      .catch((err) => {
        console.error("Error fetching user data:", err);
      });
  }, [posthog]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuOpen]);

  // Animate dropdown
  useEffect(() => {
    if (userMenuOpen && dropdownRef.current) {
      const options = Array.from(
        dropdownRef.current.querySelectorAll(".sidebar-user-dropdown-option")
      );
      gsap.fromTo(
        dropdownRef.current,
        { y: 32, scale: 0.92, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.32, ease: "back.out(1.7)" }
      );
      gsap.fromTo(
        options,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.22, stagger: 0.07, ease: "power2.out" },
        "-=0.18"
      );
    }
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      setUserMenuOpen(false);

      // Call logout API to clear server-side cookie
      await fetch(getApiUrl("api/auth/logout"), {
        method: "POST",
        credentials: "include",
      });

      // Clear local storage
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("user");
      localStorage.removeItem("rememberMe");
      localStorage.removeItem("rememberedEmail");

      // Navigate to login page
      navigate("/");
    } catch (error) {
      console.error("Logout error:", error);
      // Even if API call fails, clear local storage and navigate
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("user");
      localStorage.removeItem("rememberMe");
      localStorage.removeItem("rememberedEmail");
      navigate("/");
    }
  };

  const handleLinkClick = (label) => {
    if (label === "Dashboard") {
      navigate("/dashboard");
    } else if (label === "Summarize") {
      navigate("/summarize");
    } else if (label === "My Task") {
      navigate("/mytask");
    } else if (label === "Deputed Task") {
      navigate("/task");
    } else if (label === "Groups") {
      navigate("/groups");
    } else if (label === "Project") {
      navigate("/project");
    } else if (label === "Roles") {
      navigate("/roles");
    } else if (label === "Daily Checklist") {
      // Toggle the Daily Checklist submenu dropdown
      setDailyChecklistSubmenuOpen((prev) => !prev);
      return; // Don't close sidebar yet
    }
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  // Handler for password change
  const handleChangePassword = async ({
    oldPassword,
    newPassword,
    confirmPassword,
  }) => {
    try {
      // Use the current user state instead of localStorage
      if (!user || !user.userId) {
        window.alert(
          "User information not available. Please refresh the page."
        );
        return;
      }

      const res = await fetch(
        `${process.env.REACT_APP_BASE_URL}api/auth/change-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include", // Include cookies for authentication
          body: JSON.stringify({
            userId: user.userId,
            oldPassword,
            newPassword,
            confirmPassword,
          }),
        }
      );
      const data = await res.json();
      if (data.success) {
        window.alert("Password changed successfully!");
        setShowChangePassword(false);
      } else {
        window.alert(data.message || "Failed to change password.");
      }
    } catch (err) {
      window.alert("Network error. Please try again.");
    }
  };

  return (
    <>
      <aside
        className={`sidebar${sidebarOpen ? "" : " collapsed"}${isMobile ? " mobile" : ""
          }`}
        onMouseEnter={() => {
          if (!sidebarOpen && !isMobile) setSidebarOpen(true);
        }}
        onMouseLeave={() => {
          if (sidebarOpen && !isMobile) setSidebarOpen(false);
        }}
      >
        <div className="sidebar-content">
          <div className="sidebar-top-row">
            {sidebarOpen && (
              <div className="sidebar-header">
                <img src={relayLogo} alt="Relay" className="sidebar-logo" />
              </div>
            )}
            {!isMobile && (
              <button
                className="sidebar-hamburger"
                onClick={() => setSidebarOpen((open) => !open)}
              >
                <FaBars />
              </button>
            )}
          </div>

          <nav className="sidebar-nav">
            {sidebarLinks.map((link) => (
              <div key={link.label} style={{ position: "relative" }}>
                <div
                  className={`sidebar-link${location.pathname === getLinkPath(link.label) ? " active" : ""
                    }`}
                  onClick={() => handleLinkClick(link.label)}
                >
                  <span className="sidebar-icon">{link.icon}</span>
                  {sidebarOpen && (
                    <span className="sidebar-label">{link.label}</span>
                  )}
                  {link.label === "Daily Checklist" && (
                    <span
                      style={{
                        marginLeft: "auto",
                        fontSize: "12px",
                        transition: "transform 0.2s",
                        transform: dailyChecklistSubmenuOpen ? "rotate(180deg)" : "rotate(0)",
                      }}
                    >
                      ▼
                    </span>
                  )}
                </div>

                {/* Daily Checklist Submenu Dropdown */}
                {link.label === "Daily Checklist" && dailyChecklistSubmenuOpen && sidebarOpen && (
                  <div
                    ref={dailyChecklistDropdownRef}
                    style={{
                      position: "relative",
                      left: "0",
                      top: "0",
                      marginLeft: "0",
                      marginTop: "8px",
                      background: "#f9fafb",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                      minWidth: "100%",
                      zIndex: "50",
                      overflow: "hidden",
                      border: "1px solid #e0e0e0",
                      animation: "slideDown 0.3s ease-out"
                    }}
                  >
                    <button
                      onClick={() => {
                        navigate("/yesno?tab=planning");
                        setDailyChecklistSubmenuOpen(false);
                        if (isMobile) setSidebarOpen(false);
                      }}
                      style={{
                        width: "100%",
                        padding: "12px 16px",
                        border: "none",
                        background: "none",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "14px",
                        color: "#333",
                        transition: "background 0.2s",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = "#e3f2fd")
                      }
                      onMouseOut={(e) =>
                        (e.currentTarget.style.background = "none")
                      }
                    >
                      📋 Planning
                    </button>
                    <button
                      onClick={() => {
                        navigate("/yesno?tab=execution");
                        setDailyChecklistSubmenuOpen(false);
                        if (isMobile) setSidebarOpen(false);
                      }}
                      style={{
                        width: "100%",
                        padding: "12px 16px",
                        border: "none",
                        background: "none",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "14px",
                        color: "#333",
                        transition: "background 0.2s",
                        borderTop: "1px solid #e0e0e0",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = "#e3f2fd")
                      }
                      onMouseOut={(e) =>
                        (e.currentTarget.style.background = "none")
                      }
                    >
                      ✅ Execution
                    </button>
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div
            className="sidebar-user"
            ref={userMenuRef}
            onClick={() => setUserMenuOpen((open) => !open)}
            style={{ cursor: "pointer", position: "relative" }}
          >
            <img src={relayLogo} alt="RELAY" className="sidebar-user-logo" />
            {sidebarOpen && (
              <div>
                <div className="sidebar-user-name">
                  {user.FirstName || user.email || "User"}
                </div>
              </div>
            )}
            {userMenuOpen && (
              <div
                ref={dropdownRef}
                style={{
                  position: "absolute",
                  bottom: "100%",
                  left: "50%",
                  transform: "translateX(-50%)",
                  marginBottom: 22,
                  background: "#fff",
                  borderRadius: 18,
                  boxShadow: "0 8px 32px rgba(60,60,120,0.16)",
                  minWidth: 210,
                  padding: "18px 0 12px 0",
                  border: "1.5px solid #f2f2f2",
                  backgroundClip: "padding-box",
                  zIndex: 100,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: 2,
                  fontSize: 17,
                  fontWeight: 400,
                  letterSpacing: 0.01,
                  boxSizing: "border-box",
                  transition: "box-shadow 0.2s",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    bottom: -12,
                    transform: "translateX(-50%)",
                    width: 0,
                    height: 0,
                    borderLeft: "10px solid transparent",
                    borderRight: "10px solid transparent",
                    borderTop: "12px solid #fff",
                    filter: "drop-shadow(0 2px 4px rgba(60,60,120,0.10))",
                    zIndex: 101,
                  }}
                />
                <button
                  className="sidebar-user-dropdown-option"
                  style={{
                    background: "none",
                    border: "none",
                    outline: "none",
                    padding: "12px 28px 10px 28px",
                    fontSize: 17,
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "background 0.18s",
                    color: "#222",
                    borderRadius: 10,
                  }}
                  onMouseOver={(e) =>
                    (e.currentTarget.style.background = "#f3f0ff")
                  }
                  onMouseOut={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate("/myprofile");
                  }}
                >
                  My Profile
                </button>
                <button
                  className="sidebar-user-dropdown-option"
                  style={{
                    background: "none",
                    border: "none",
                    outline: "none",
                    padding: "12px 28px 10px 28px",
                    fontSize: 17,
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "background 0.18s",
                    color: "#222",
                    borderRadius: 10,
                  }}
                  onMouseOver={(e) =>
                    (e.currentTarget.style.background = "#f3f0ff")
                  }
                  onMouseOut={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                  onClick={() => {
                    setUserMenuOpen(false);
                    setShowChangePassword(true);
                  }}
                >
                  Change Password
                </button>
                <button
                  className="sidebar-logout-btn sidebar-user-dropdown-option"
                  style={{
                    background: "none",
                    border: "none",
                    outline: "none",
                    padding: "12px 28px 10px 28px",
                    fontSize: 17,
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "background 0.18s",
                    color: "#e53935",
                    fontWeight: 600,
                    borderRadius: 10,
                  }}
                  onClick={handleLogout}
                  onMouseOver={(e) =>
                    (e.currentTarget.style.background = "#fbe9e7")
                  }
                  onMouseOut={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
      <ChangePasswordModal
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
        onSave={handleChangePassword}
      />
    </>
  );
};

export default Sidebar;
