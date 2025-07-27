import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import './MyProfile.css';
import { FaEnvelope, FaPhone, FaBuilding, FaUserTie, FaMapMarkerAlt, FaLinkedin, FaUser, FaCalendarAlt, FaVenusMars, FaUserCheck, FaStar, FaEdit, FaSave, FaTimes, FaCrown, FaBriefcase, FaIdCard } from 'react-icons/fa';

const getInitials = (first, last) => {
  if (!first && !last) return '?';
  return `${(first || '').charAt(0)}${(last || '').charAt(0)}`.toUpperCase();
};

const fieldList = [
  { key: 'dob', label: 'Date of Birth', icon: <FaCalendarAlt className="profile-icon" />, section: 'Personal' },
  { key: 'gender', label: 'Gender', icon: <FaVenusMars className="profile-icon" />, section: 'Personal' },
  { key: 'address', label: 'Address', icon: <FaMapMarkerAlt className="profile-icon" />, section: 'Personal' },
  { key: 'altContact', label: 'Alternate Contact', icon: <FaPhone className="profile-icon" />, section: 'Personal' },
  { key: 'linkedin', label: 'LinkedIn', icon: <FaLinkedin className="profile-icon" />, section: 'Personal' },
  { key: 'manager', label: 'Manager', icon: <FaUserTie className="profile-icon" />, section: 'Work' },
  { key: 'joiningDate', label: 'Joining Date', icon: <FaCalendarAlt className="profile-icon" />, section: 'Work' },
  { key: 'status', label: 'Status', icon: <FaUserCheck className="profile-icon" />, section: 'Work' },
  { key: 'skills', label: 'Skills', icon: <FaStar className="profile-icon" />, section: 'Work' },
  { key: 'workEmail', label: 'Work Email', icon: <FaEnvelope className="profile-icon" />, section: 'Personal' },
];

const MyProfile = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const initials = getInitials(user.FirstName, user.LastName);

  const [loading, setLoading] = useState(true);
  const [extra, setExtra] = useState({
    dob: user.dob || '',
    gender: user.gender || '',
    joiningDate: user.joiningDate || '',
    manager: user.manager || '',
    workEmail: user.workEmail || user.email || '',
    altContact: user.altContact || '',
    address: user.address || '',
    linkedin: user.linkedin || '',
    status: user.status || 'Active',
    skills: user.skills || '',
  });
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [fieldsToEdit, setFieldsToEdit] = useState([]);
  const [departmentName, setDepartmentName] = useState('-');
  const [googleAccessToken, setGoogleAccessToken] = useState(null);

  // Fetch extra details from backend
  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      const res = await fetch(`http://localhost:5000/api/profile/details/${user.EmpCode}`);
      const data = await res.json();
      setExtra({
        dob: data.dob || '',
        gender: data.gender || '',
        joiningDate: data.joiningDate || '',
        manager: data.manager || '',
        workEmail: data.workEmail || user.email || '',
        altContact: data.altContact || '',
        address: data.address || '',
        linkedin: data.linkedin || '',
        status: data.status || 'Active',
        skills: data.skills || '',
      });
      if (user.department_id) {
        try {
          const deptRes = await fetch(`http://localhost:5000/api/auth/departments/${user.department_id}`);
          const deptData = await deptRes.json();
          setDepartmentName(deptData.name || '-');
        } catch {
          setDepartmentName('-');
        }
      } else {
        setDepartmentName('-');
      }
      setLoading(false);
    };
    
    // Fetch Google connection status
    const fetchGoogleConnectionStatus = async () => {
      try {
        const statusRes = await fetch(`http://localhost:5000/api/auth/google/status/${user.userId || user.id}`);
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setGoogleAccessToken(statusData.connected ? 'connected' : null);
        }
      } catch (error) {
        console.error('Error fetching Google connection status:', error);
      }
    };
    
    fetchDetails();
    fetchGoogleConnectionStatus();
  }, [user.EmpCode, user.userId, user.id]);

  const handleEdit = () => {
    const fields = Object.keys(extra).filter(
      key => !user[key] && (!extra[key] || extra[key] === '-' || extra[key] === '#')
    );
    setFieldsToEdit(fields);
    setEditMode(true);
  };

  const handleChange = (e, key) => {
    setExtra({ ...extra, [key]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('http://localhost:5000/api/profile/save-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ EmpCode: user.EmpCode, ...extra })
      });
      const data = await response.json();
      if (data.success) {
        setEditMode(false);
        setMessage('Profile details saved successfully!');
        const res = await fetch(`http://localhost:5000/api/profile/details/${user.EmpCode}`);
        const newData = await res.json();
        setExtra({
          dob: newData.dob || '',
          gender: newData.gender || '',
          joiningDate: newData.joiningDate || '',
          manager: newData.manager || '',
          workEmail: newData.workEmail || user.email || '',
          altContact: newData.altContact || '',
          address: newData.address || '',
          linkedin: newData.linkedin || '',
          status: newData.status || 'Active',
          skills: newData.skills || '',
        });
      } else {
        setMessage(data.message || 'Failed to save profile details.');
      }
    } catch (err) {
      setMessage('Network error. Please try again.');
    }
    setSaving(false);
  };

  const handleCancel = () => {
    setEditMode(false);
    setMessage('');
  };

  if (loading) {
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
                <h1 className="profile-name">{user.FirstName || '-'} {user.LastName || ''}</h1>
                <div className="profile-role">
                  <FaBriefcase className="profile-role-icon" />
                  <span>{user.Role || '-'}</span>
                </div>
                <div className="profile-emp-code">
                  <FaIdCard className="profile-emp-icon" />
                  <span>Employee Code: {user.EmpCode || '-'}</span>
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
                  <button className="profile-save-btn" onClick={handleSave} disabled={saving}>
                    <FaSave />
                    <span>{saving ? 'Saving...' : 'Save'}</span>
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
          <div className={`profile-message ${message.includes('successfully') ? 'success' : 'error'}`}>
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
                  {editMode && fieldsToEdit.includes('dob') ? (
                    <input 
                      type="text" 
                      value={extra.dob} 
                      onChange={e => handleChange(e, 'dob')} 
                      placeholder="Enter Date of Birth"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.dob || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Gender</label>
                  {editMode && fieldsToEdit.includes('gender') ? (
                    <input 
                      type="text" 
                      value={extra.gender} 
                      onChange={e => handleChange(e, 'gender')} 
                      placeholder="Enter Gender"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.gender || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Address</label>
                  {editMode && fieldsToEdit.includes('address') ? (
                    <input 
                      type="text" 
                      value={extra.address} 
                      onChange={e => handleChange(e, 'address')} 
                      placeholder="Enter Address"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.address || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Alternate Contact</label>
                  {editMode && fieldsToEdit.includes('altContact') ? (
                    <input 
                      type="text" 
                      value={extra.altContact} 
                      onChange={e => handleChange(e, 'altContact')} 
                      placeholder="Enter Alternate Contact"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.altContact || '-'}</span>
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
                  <span className="profile-value">{user.Location || '-'}</span>
                </div>
                <div className="profile-field">
                  <label>Manager</label>
                  {editMode && fieldsToEdit.includes('manager') ? (
                    <input 
                      type="text" 
                      value={extra.manager} 
                      onChange={e => handleChange(e, 'manager')} 
                      placeholder="Enter Manager"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.manager || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Joining Date</label>
                  {editMode && fieldsToEdit.includes('joiningDate') ? (
                    <input 
                      type="text" 
                      value={extra.joiningDate} 
                      onChange={e => handleChange(e, 'joiningDate')} 
                      placeholder="Enter Joining Date"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.joiningDate || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Status</label>
                  {editMode && fieldsToEdit.includes('status') ? (
                    <input 
                      type="text" 
                      value={extra.status} 
                      onChange={e => handleChange(e, 'status')} 
                      placeholder="Enter Status"
                      className="profile-input"
                    />
                  ) : (
                    <span className={`profile-status ${extra.status?.toLowerCase()}`}>
                      {extra.status || '-'}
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
                  {editMode && fieldsToEdit.includes('workEmail') ? (
                    <input 
                      type="email" 
                      value={extra.workEmail} 
                      onChange={e => handleChange(e, 'workEmail')} 
                      placeholder="Enter Work Email"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.workEmail || user.email || '-'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>LinkedIn</label>
                  {editMode && fieldsToEdit.includes('linkedin') ? (
                    <input 
                      type="url" 
                      value={extra.linkedin} 
                      onChange={e => handleChange(e, 'linkedin')} 
                      placeholder="Enter LinkedIn URL"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">
                      {extra.linkedin ? (
                        <a href={extra.linkedin} target="_blank" rel="noopener noreferrer" className="profile-link">
                          {extra.linkedin}
                        </a>
                      ) : '-'}
                    </span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Contact Number</label>
                  <span className="profile-value">{user.ContactNo || '-'}</span>
                </div>
                <div className="profile-field">
                  <label>Skills</label>
                  {editMode && fieldsToEdit.includes('skills') ? (
                    <input 
                      type="text" 
                      value={extra.skills} 
                      onChange={e => handleChange(e, 'skills')} 
                      placeholder="Enter Skills"
                      className="profile-input"
                    />
                  ) : (
                    <span className="profile-value">{extra.skills || '-'}</span>
                  )}
                </div>
              </div>
            </div>

              {/* Google Account Integration Section */}
              <div className="profile-section">
                <div className="profile-section-header">
                  <div className="profile-section-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                  </div>
                  <h2>Google Integration</h2>
                </div>
                <div className="profile-fields">
                  <div className="profile-field">
                                         <label>Google Account Status</label>
                     <div className="profile-value">
                       {googleAccessToken ? (
                        <div className="google-connected">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                          Connected
                        </div>
                      ) : (
                        <div className="google-not-connected">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                          </svg>
                          Not Connected
                        </div>
                      )}
                    </div>
                  </div>
                                     <div className="profile-field">
                     <label>Task Sync</label>
                     <div className="profile-value">
                       {googleAccessToken ? (
                        <span className="sync-enabled">Tasks will sync to Google Tasks</span>
                      ) : (
                        <span className="sync-disabled">Connect Google account to sync tasks</span>
                      )}
                    </div>
                  </div>
                                     {!googleAccessToken && (
                    <div className="profile-field">
                      <label>Connect Google Account</label>
                      <div className="profile-value">
                                                 <button 
                           className="connect-google-btn"
                           onClick={() => {
                             // Trigger Google OAuth flow
                             if (window.google && window.google.accounts) {
                               window.google.accounts.id.prompt();
                             } else {
                               // Fallback: redirect to login with Google
                               window.location.href = '/login?google=true';
                             }
                           }}
                         >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                          Connect Google Account
                        </button>
                      </div>
                    </div>
                  )}
                </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyProfile; 