import React, { useState, useEffect } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import "./MyProfile.css";
import {
  FaEnvelope,
  FaPhone,
  FaBuilding,
  FaUserTie,
  FaMapMarkerAlt,
  FaLinkedin,
  FaUser,
  FaCalendarAlt,
  FaVenusMars,
  FaUserCheck,
  FaStar,
  FaEdit,
  FaSave,
  FaTimes,
  FaCrown,
  FaBriefcase,
  FaIdCard,
} from "react-icons/fa";

const getInitials = (first, last) => {
  if (!first && !last) return "?";
  return `${(first || "").charAt(0)}${(last || "").charAt(0)}`.toUpperCase();
};

const fieldList = [
  {
    key: "dob",
    label: "Date of Birth",
    icon: <FaCalendarAlt className="profile-icon" />,
    section: "Personal",
  },
  {
    key: "gender",
    label: "Gender",
    icon: <FaVenusMars className="profile-icon" />,
    section: "Personal",
  },
  {
    key: "address",
    label: "Address",
    icon: <FaMapMarkerAlt className="profile-icon" />,
    section: "Personal",
  },
  {
    key: "altContact",
    label: "Alternate Contact",
    icon: <FaPhone className="profile-icon" />,
    section: "Personal",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    icon: <FaLinkedin className="profile-icon" />,
    section: "Personal",
  },
  {
    key: "manager",
    label: "Manager",
    icon: <FaUserTie className="profile-icon" />,
    section: "Work",
  },
  {
    key: "joiningDate",
    label: "Joining Date",
    icon: <FaCalendarAlt className="profile-icon" />,
    section: "Work",
  },
  {
    key: "status",
    label: "Status",
    icon: <FaUserCheck className="profile-icon" />,
    section: "Work",
  },
  {
    key: "skills",
    label: "Skills",
    icon: <FaStar className="profile-icon" />,
    section: "Work",
  },
  {
    key: "workEmail",
    label: "Work Email",
    icon: <FaEnvelope className="profile-icon" />,
    section: "Personal",
  },
];

const MyProfile = () => {
  const [user, setUser] = useState(null);
  const [initials, setInitials] = useState("?");

  const [loading, setLoading] = useState(true);
  const [extra, setExtra] = useState({
    dob: "",
    gender: "",
    joiningDate: "",
    manager: "",
    workEmail: "",
    altContact: "",
    address: "",
    linkedin: "",
    status: "Active",
    skills: "",
  });
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldsToEdit, setFieldsToEdit] = useState([]);
  const [departmentName, setDepartmentName] = useState("-");
  const [googleAccessToken, setGoogleAccessToken] = useState(null);

  // Fetch user info and extra details from backend
  useEffect(() => {
    const fetchUserAndDetails = async () => {
      setLoading(true);
      const userRes = await fetch(
        `${process.env.REACT_APP_BASE_URL}api/auth/me`,
        {
          credentials: "include",
        }
      );
      const userData = await userRes.json();
      if (userData.user) {
        setUser(userData.user);
        setInitials(
          getInitials(userData.user.FirstName, userData.user.LastName)
        );
        // Fetch extra details
        const res = await fetch(`${process.env.REACT_APP_BASE_URL}api/profile/details/${userData.user.EmpCode}`, { credentials: 'include' });
        const data = await res.json();
        setExtra({
          dob: data.dob || "",
          gender: data.gender || "",
          joiningDate: data.joiningDate || "",
          manager: data.manager || "",
          workEmail: data.workEmail || userData.user.email || "",
          altContact: data.altContact || "",
          address: data.address || "",
          linkedin: data.linkedin || "",
          status: data.status || "Active",
          skills: data.skills || "",
        });
        if (userData.user.department_id) {
          try {
            const deptRes = await fetch(
              `${process.env.REACT_APP_BASE_URL}api/auth/departments/${userData.user.department_id}`
            );
            const deptData = await deptRes.json();
            setDepartmentName(deptData.name || "-");
          } catch {
            setDepartmentName("-");
          }
        } else {
          setDepartmentName("-");
        }
        // Fetch Google connection status
        try {
          const userId =
            userData.user.userId || userData.user.id || userData.user.sub;
          if (userId) {
            const statusRes = await fetch(
              `${process.env.REACT_APP_BASE_URL}api/auth/google/status/${userId}`
            );
            if (statusRes.ok) {
              const statusData = await statusRes.json();
              setGoogleAccessToken(statusData.connected ? "connected" : null);
            }
          }
        } catch {}
      }
      setLoading(false);
    };
    fetchUserAndDetails();
  }, []);

  const handleEdit = () => {
    const fields = Object.keys(extra).filter(
      (key) =>
        !user[key] && (!extra[key] || extra[key] === "-" || extra[key] === "#")
    );
    setFieldsToEdit(fields);
    setEditMode(true);
  };

  const handleChange = (e, key) => {
    setExtra({ ...extra, [key]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}api/profile/save-details`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ EmpCode: user.EmpCode, ...extra }),
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setEditMode(false);
        setMessage('Profile details saved successfully!');
        const res = await fetch(`${process.env.REACT_APP_BASE_URL}api/profile/details/${user.EmpCode}`, { credentials: 'include' });
        const newData = await res.json();
        setExtra({
          dob: newData.dob || "",
          gender: newData.gender || "",
          joiningDate: newData.joiningDate || "",
          manager: newData.manager || "",
          workEmail: newData.workEmail || user.email || "",
          altContact: newData.altContact || "",
          address: newData.address || "",
          linkedin: newData.linkedin || "",
          status: newData.status || "Active",
          skills: newData.skills || "",
        });
      } else {
        setMessage(data.message || "Failed to save profile details.");
      }
    } catch (err) {
      setMessage("Network error. Please try again.");
    }
    setSaving(false);
  };

  const handleCancel = () => {
    setEditMode(false);
    setMessage("");
  };

  if (loading || !user) {
    return (
      <DashboardLayout>
        <div className="profile-container">
          <div className="profile-loading">
            <div className="loading-spinner"></div>
            <p>Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="profile-container">
        {/* Header Section */}
        <div className="profile-header">
          <div className="profile-header-content">
            <div className="profile-avatar-section">
              <div className="profile-avatar">
                <span className="profile-avatar-text">{initials}</span>
                <div className="profile-avatar-status"></div>
              </div>
              <div className="profile-info">
                <h1 className="profile-name">
                  {user.FirstName || "-"} {user.LastName || ""}
                </h1>
                <div className="profile-role">
                  <FaBriefcase className="profile-role-icon" />
                  <span>{user.Role || "-"}</span>
                </div>
                <div className="profile-emp-code">
                  <FaIdCard className="profile-emp-icon" />
                  <span>Employee Code: {user.EmpCode || "-"}</span>
                </div>
              </div>
            </div>
            <div className="profile-actions">
              {!editMode ? (
                <button className="profile-edit-btn" onClick={handleEdit}>
                  <FaEdit />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <div className="profile-action-buttons">
                  <button
                    className="profile-save-btn"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    <FaSave />
                    <span>{saving ? "Saving..." : "Save"}</span>
                  </button>
                  <button className="profile-cancel-btn" onClick={handleCancel}>
                    <FaTimes />
                    <span>Cancel</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Message Display */}
        {message && (
          <div
            className={`profile-message ${
              message.includes("successfully") ? "success" : "error"
            }`}
          >
            {message}
          </div>
        )}

        {/* Main Content */}
        <div className="profile-content">
          <div className="profile-grid">
            {/* Personal Information */}
            <div className="profile-section">
              <div className="profile-section-header">
                <FaUser className="profile-section-icon" />
                <h2>Personal Information</h2>
              </div>
              <div className="profile-fields">
                <div className="profile-field">
                  <label>Date of Birth</label>
                  {editMode && fieldsToEdit.includes("dob") ? (
                    <input
                      type="text"
                      value={extra.dob}
                      onChange={(e) => handleChange(e, "dob")}
                      placeholder="Enter Date of Birth"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.dob || "-"}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Gender</label>
                  {editMode && fieldsToEdit.includes("gender") ? (
                    <input
                      type="text"
                      value={extra.gender}
                      onChange={(e) => handleChange(e, "gender")}
                      placeholder="Enter Gender"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.gender || "-"}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Address</label>
                  {editMode && fieldsToEdit.includes("address") ? (
                    <input
                      type="text"
                      value={extra.address}
                      onChange={(e) => handleChange(e, "address")}
                      placeholder="Enter Address"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.address || "-"}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Alternate Contact</label>
                  {editMode && fieldsToEdit.includes("altContact") ? (
                    <input
                      type="text"
                      value={extra.altContact}
                      onChange={(e) => handleChange(e, "altContact")}
                      placeholder="Enter Alternate Contact"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.altContact || "-"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Work Information */}
            <div className="profile-section">
              <div className="profile-section-header">
                <FaBuilding className="profile-section-icon" />
                <h2>Work Information</h2>
              </div>
              <div className="profile-fields">
                <div className="profile-field">
                  <label>Department</label>
                  <span className="profile-value">{departmentName}</span>
                </div>
                <div className="profile-field">
                  <label>Location</label>
                  <span className="profile-value">{user.Location || "-"}</span>
                </div>
                <div className="profile-field">
                  <label>Manager</label>
                  {editMode && fieldsToEdit.includes("manager") ? (
                    <input
                      type="text"
                      value={extra.manager}
                      onChange={(e) => handleChange(e, "manager")}
                      placeholder="Enter Manager"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.manager || "-"}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Joining Date</label>
                  {editMode && fieldsToEdit.includes("joiningDate") ? (
                    <input
                      type="text"
                      value={extra.joiningDate}
                      onChange={(e) => handleChange(e, "joiningDate")}
                      placeholder="Enter Joining Date"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.joiningDate || "-"}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Status</label>
                  {editMode && fieldsToEdit.includes("status") ? (
                    <input
                      type="text"
                      value={extra.status}
                      onChange={(e) => handleChange(e, "status")}
                      placeholder="Enter Status"
                      className="profile-input"
                    />
                  ) : (
                    <span
                      className={`profile-status ${extra.status?.toLowerCase()}`}
                    >
                      {extra.status || "-"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Contact & Skills */}
            <div className="profile-section">
              <div className="profile-section-header">
                <FaEnvelope className="profile-section-icon" />
                <h2>Contact & Skills</h2>
              </div>
              <div className="profile-fields">
                <div className="profile-field">
                  <label>Work Email</label>
                  {editMode && fieldsToEdit.includes("workEmail") ? (
                    <input
                      type="email"
                      value={extra.workEmail}
                      onChange={(e) => handleChange(e, "workEmail")}
                      placeholder="Enter Work Email"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.workEmail || user.email || "-"}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>LinkedIn</label>
                  {editMode && fieldsToEdit.includes("linkedin") ? (
                    <input
                      type="url"
                      value={extra.linkedin}
                      onChange={(e) => handleChange(e, "linkedin")}
                      placeholder="Enter LinkedIn URL"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.linkedin ? (
                        <a
                          href={extra.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="profile-link"
                        >
                          {extra.linkedin}
                        </a>
                      ) : (
                        "-"
                      )}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Contact Number</label>
                  <span className="profile-value">{user.ContactNo || "-"}</span>
                </div>
                <div className="profile-field">
                  <label>Skills</label>
                  {editMode && fieldsToEdit.includes("skills") ? (
                    <input
                      type="text"
                      value={extra.skills}
                      onChange={(e) => handleChange(e, "skills")}
                      placeholder="Enter Skills"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.skills || "-"}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyProfile;
