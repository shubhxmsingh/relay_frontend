import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CreateYesNoModal from '../components/CreateYesNoModal';
import BulkUploadYesNoModal from '../components/BulkUploadYesNoModal';
import getApiUrl from '../utils/api';
import './YesNo.css';
import DashboardLayout from '../layouts/DashboardLayout';

const YesNo = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('planning');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [filterFreq, setFilterFreq] = useState('All');
  const [search, setSearch] = useState('');
  const [yesNoList, setYesNoList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState({
    name: '',
    designation: '',
    department: '',
  });
  const [showDepartment, setShowDepartment] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [editingPlannedId, setEditingPlannedId] = useState(null);
  const [editingPlannedTimes, setEditingPlannedTimes] = useState({ from: '', to: '' });
  const [editingExecutionId, setEditingExecutionId] = useState(null);
  const [editingExecutionData, setEditingExecutionData] = useState({
    actualSubject: '',
    actualFromTime: '',
    actualToTime: '',
    plannedQty: '',
    actualQty: '',
    marks: '',
    yesStatus: false,
    noStatus: false,
  });
  const [todayDate] = useState(new Date()); // Today's date for filtering
  const [showRemarksModal, setShowRemarksModal] = useState(false);
  const [remarksData, setRemarksData] = useState({
    remarks: '',
    yesNoId: null,
    yesStatus: false,
    noStatus: false,
  });
  const [viewRemarksData, setViewRemarksData] = useState(null);
  const [isTodayExpanded, setIsTodayExpanded] = useState(true);
  const [isPastExpanded, setIsPastExpanded] = useState(false);

  const toLocalDateKey = (dateInput) => {
    if (!dateInput) return null;
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const dateKeyToDate = (dateKey) => {
    if (!dateKey || typeof dateKey !== 'string') return null;
    const parts = dateKey.split('-');
    if (parts.length !== 3) return null;
    const [year, month, day] = parts.map((value) => parseInt(value, 10));
    if ([year, month, day].some(Number.isNaN)) return null;
    return new Date(year, month - 1, day);
  };

  // Get today's date formatted (YYYY-MM-DD)
  const getTodayDateString = () => {
    return toLocalDateKey(new Date());
  };

  const formatDateForDisplay = (isoDate) => {
    if (!isoDate) return '';
    const localKey = typeof isoDate === 'string' && isoDate.includes('T')
      ? toLocalDateKey(isoDate)
      : isoDate;
    if (!localKey) return '';
    const parts = localKey.split('-');
    if (parts.length !== 3) return isoDate;
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  };

  const handleToggleKeyPress = (event, toggleFn) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleFn((prev) => !prev);
    }
  };

  // Filter Yes/No items for today (or specific date for recurring items)
  const filterForToday = (items) => {
    const todayStr = getTodayDateString();
    return items.filter((item) => {
      if (!item.occurrenceDate) {
        return !item.isRecurring; // Show non-recurring items even without occurrence date
      }
      const itemDateStr = toLocalDateKey(item.occurrenceDate);
      return itemDateStr === todayStr;
    });
  };

  const applyUserData = (rawUser) => {
    if (!rawUser || typeof rawUser !== 'object') {
      return false;
    }

    const firstName = (
      rawUser.FirstName ||
      rawUser.first_name ||
      rawUser.firstName ||
      ''
    ).toString();
    const lastName = (
      rawUser.LastName ||
      rawUser.last_name ||
      rawUser.lastName ||
      ''
    ).toString();
    const fullName = `${firstName} ${lastName}`
      .replace(/\s+/g, ' ')
      .trim();

    const department = (
      rawUser.DepartmentName ||
      rawUser.department_name ||
      rawUser.departmentName ||
      rawUser.department ||
      rawUser.Department?.name ||
      rawUser.departmentTitle ||
      ''
    )
      .toString()
      .trim();

    const designation = (
      rawUser.DesignationName ||
      rawUser.designation ||
      rawUser.designationName ||
      rawUser.Designation?.name ||
      rawUser.role ||
      ''
    )
      .toString()
      .trim();

    setUser({
      name: fullName || rawUser.name || rawUser.fullName || '',
      designation: designation || '',
      department: department || '',
    });
    return true;
  };

  useEffect(() => {
    let isMounted = true;

    const loadUser = async () => {
      try {
        const localData = localStorage.getItem('user');
        if (localData) {
          const parsed = JSON.parse(localData);
          if (applyUserData(parsed)) {
            return;
          }
        }
      } catch (err) {
        console.error('Error parsing stored user data:', err);
      }

      try {
        const response = await fetch(getApiUrl('api/auth/me'), {
          method: 'GET',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch user profile: ${response.status}`);
        }

        const data = await response.json();
        const resolvedUser = data?.user || data;
        if (isMounted && resolvedUser) {
          try {
            const existing = localStorage.getItem('user');
            if (!existing) {
              localStorage.setItem('user', JSON.stringify(resolvedUser));
            }
          } catch {}
          applyUserData(resolvedUser);
        }
      } catch (err) {
        console.error('Error loading user profile:', err);
        if (isMounted) {
          setUser((prev) => ({
            name: prev.name || '',
            designation: prev.designation || '',
            department: prev.department || '',
          }));
        }
      }
    };

    loadUser();

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Yes/No list from backend
  const fetchYesNoList = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(getApiUrl('api/yesno/list'), {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setYesNoList(data.data || []);
      } else {
        setError(data.message || 'Failed to fetch Yes/No list');
      }
    } catch (err) {
      console.error('Error fetching Yes/No list:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchYesNoList();
  }, []);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await fetch(getApiUrl('api/departments'), {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch departments: ${response.status}`);
        }

        const data = await response.json();
        if (Array.isArray(data)) {
          setDepartments(data);
        }
      } catch (deptErr) {
        console.error('Error fetching departments:', deptErr);
      }
    };

    fetchDepartments();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'planning' || tab === 'execution') setActiveTab(tab);
  }, [location.search]);

  // Filter for today's items first, then apply frequency and search filters
  const todayItems = filterForToday(yesNoList);

  // Get current date string
  const todayStr = getTodayDateString();
  const todayDisplayLabel = formatDateForDisplay(todayStr);

  // Separate today's items and past items
  const currentDateItems = todayItems.filter((item) => {
    if (!item.occurrenceDate) return !item.isRecurring;
    const itemDateStr = toLocalDateKey(item.occurrenceDate);
    return itemDateStr === todayStr;
  });

  const frequencyMap = currentDateItems.reduce(
    (acc, item) => {
      const freq = (item.frequency || '').trim();
      if (freq) {
        acc[freq] = (acc[freq] || 0) + 1;
      }
      acc.All += 1;
      return acc;
    },
    { All: 0 }
  );

  const frequencyFilters = [
    { label: 'All', count: frequencyMap.All || 0, color: '#a855f7' },
    { label: 'Daily', count: frequencyMap.Daily || 0, color: '#3b82f6' },
    { label: 'Weekly', count: frequencyMap.Weekly || 0, color: '#f97316' },
    { label: 'Monthly', count: frequencyMap.Monthly || 0, color: '#22c55e' },
    { label: 'Quarterly', count: frequencyMap.Quarterly || 0, color: '#ec4899' },
    { label: 'Yearly', count: frequencyMap.Yearly || 0, color: '#9ca3af' },
  ];

  const pastItems = yesNoList.filter((item) => {
    if (!item.occurrenceDate) return false;
    const itemDateStr = toLocalDateKey(item.occurrenceDate);
    if (!itemDateStr) return false;
    const todayDate = dateKeyToDate(todayStr);
    const itemDate = dateKeyToDate(itemDateStr);
    if (!todayDate || !itemDate) return false;
    if (itemDate >= todayDate) return false;
    const diffMs = todayDate - itemDate;
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    return diffDays > 0 && diffDays <= 4;
  });

  const filteredList = currentDateItems.filter((item) => {
    const frequencyValue = (item.frequency || '').trim();
    if (filterFreq !== 'All' && frequencyValue !== filterFreq) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const filteredPastList = pastItems.filter((item) => {
    const frequencyValue = (item.frequency || '').trim();
    if (filterFreq !== 'All' && frequencyValue !== filterFreq) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleModalSubmit = (createdYesNo) => {
    if (createdYesNo) {
      setYesNoList((prev) => [createdYesNo, ...prev]);
    }
    setShowCreateModal(false);
  };

  const convertTo12HourFormat = (timeInput) => {
    if (!timeInput) return '';
    const trimmed = timeInput.toString().trim();
    if (!trimmed) return '';

    const ampmMatch = trimmed.match(/^([0-1]?\d):([0-5]\d)\s*(AM|PM)$/i);
    if (ampmMatch) {
      const hours = parseInt(ampmMatch[1], 10) % 12 || 12;
      const minutes = ampmMatch[2];
      const period = ampmMatch[3].toUpperCase();
      return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
    }

    const hhmmMatch = trimmed.match(/^([0-2]?\d):([0-5]\d)$/);
    if (!hhmmMatch) {
      return trimmed;
    }

    const hours24 = parseInt(hhmmMatch[1], 10);
    const minutes = hhmmMatch[2];
    if (Number.isNaN(hours24)) {
      return trimmed;
    }

    const period = hours24 >= 12 ? 'PM' : 'AM';
    const displayHour = hours24 % 12 || 12;
    return `${String(displayHour).padStart(2, '0')}:${minutes} ${period}`;
  };

  const convertTo24HourFormat = (timeInput) => {
    if (!timeInput) return null;
    const trimmed = timeInput.toString().trim();
    if (!trimmed) return null;

    const ampmMatch = trimmed.match(/^([0-1]?\d):([0-5]\d)\s*(AM|PM)$/i);
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[1], 10);
      const minutes = ampmMatch[2];
      const period = ampmMatch[3].toUpperCase();
      if (period === 'PM' && hours < 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return `${String(hours).padStart(2, '0')}:${minutes}`;
    }

    const hhmmMatch = trimmed.match(/^([0-2]?\d):([0-5]\d)$/);
    if (hhmmMatch) {
      const hours = parseInt(hhmmMatch[1], 10);
      if (Number.isNaN(hours)) {
        return null;
      }
      return `${String(hours).padStart(2, '0')}:${hhmmMatch[2]}`;
    }

    return null;
  };

  const normalizeNumberInputValue = (value) => {
    if (value === null || value === undefined) return '';
    const normalized = value.toString().trim();
    if (!normalized) return '';
    const parsed = parseFloat(normalized.replace(/,/g, ''));
    if (Number.isNaN(parsed)) {
      return '';
    }
    return String(parsed);
  };

  const sanitizeNumberForPayload = (value) => {
    if (value === null || value === undefined) return null;
    const normalized = value.toString().trim();
    if (!normalized) return null;
    const parsed = parseFloat(normalized.replace(/,/g, ''));
    return Number.isNaN(parsed) ? null : parsed;
  };

  // Calculate time difference in minutes
  const calculateTimeDifference = (fromTime, toTime) => {
    if (!fromTime || !toTime) return 0;
    
    try {
      // If times are in 12-hour format (with AM/PM), convert to 24-hour
      let from24 = fromTime;
      let to24 = toTime;
      
      if (fromTime.includes('AM') || fromTime.includes('PM')) {
        from24 = convertTo24HourFormat(fromTime);
      }
      if (toTime.includes('AM') || toTime.includes('PM')) {
        to24 = convertTo24HourFormat(toTime);
      }
      
      if (!from24 || !to24) return 0;
      
      // Parse time in HH:MM format (24-hour)
      const [fromHours, fromMinutes] = from24.split(':').map(Number);
      const [toHours, toMinutes] = to24.split(':').map(Number);
      
      if (isNaN(fromHours) || isNaN(fromMinutes) || isNaN(toHours) || isNaN(toMinutes)) {
        return 0;
      }
  // Handle case where end time is on next day
  const fromTotalMinutes = fromHours * 60 + fromMinutes;
  const toTotalMinutes = toHours * 60 + toMinutes;
  let difference = toTotalMinutes - fromTotalMinutes;
      if (difference < 0) {
        difference += 24 * 60; // Add 24 hours
      }
      return difference;
    } catch (err) {
      return 0;
    }
  };

  // Convert minutes to hours and minutes format
  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  // Calculate total planned hours for current date
  const calculateTotalPlannedHours = () => {
    return filteredList.reduce((total, item) => {
      const diff = calculateTimeDifference(item.plannedFromTime, item.plannedToTime);
      return total + diff;
    }, 0);
  };

  // Calculate total actual hours for current date
  const calculateTotalActualHours = () => {
    return filteredList.reduce((total, item) => {
      if (item.actualFromTime && item.actualToTime) {
        const diff = calculateTimeDifference(item.actualFromTime, item.actualToTime);
        return total + diff;
      }
      return total;
    }, 0);
  };

  // Planning: Save planned times
  // Convert 24-hour time (HH:MM) to 12-hour time (HH:MM AM/PM)
  const handleSavePlanning = async (id) => {
    if (!editingPlannedTimes.from || !editingPlannedTimes.to) {
      alert('Please enter both planned times');
      return;
    }

    try {
      // Convert time format from 24-hour to 12-hour AM/PM format
      const response = await fetch(getApiUrl(`api/yesno/${id}/save-planning`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          plannedFromTime: convertTo12HourFormat(editingPlannedTimes.from),
          plannedToTime: convertTo12HourFormat(editingPlannedTimes.to),
        }),
      });

      const data = await response.json();
      if (data.success) {
        setYesNoList((prev) =>
          prev.map((item) => (item.id === id ? data.data : item))
        );
        setEditingPlannedId(null);
        setEditingPlannedTimes({ from: '', to: '' });
        alert('Planned time saved successfully!');
      } else {
        alert(data.message || 'Failed to save planned time');
      }
    } catch (error) {
      console.error('Error saving planning:', error);
      alert('Error saving planned time');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Delete this Yes/No item? This cannot be undone.');
    if (!confirmed) return;

    try {
      const response = await fetch(getApiUrl(`api/yesno/${id}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || `Failed with status ${response.status}`);
      }

      setYesNoList((prev) => prev.filter((item) => item.id !== id));
      if (editingPlannedId === id) {
        setEditingPlannedId(null);
        setEditingPlannedTimes({ from: '', to: '' });
      }
      if (editingExecutionId === id) {
        setEditingExecutionId(null);
        setEditingExecutionData({
          actualSubject: '',
          actualFromTime: '',
          actualToTime: '',
          plannedQty: '',
          actualQty: '',
          marks: '',
          yesStatus: false,
          noStatus: false,
        });
      }

      alert('Yes/No deleted successfully.');
    } catch (err) {
      console.error('Error deleting Yes/No:', err);
      alert(err.message || 'Failed to delete Yes/No item');
    }
  };

  // Execution: Save execution data
  const handleSaveExecution = async (id) => {
    try {
      const toNullableString = (value) => {
        if (value === null || value === undefined) return null;
        const trimmed = value.toString().trim();
        return trimmed.length ? trimmed : null;
      };

      const formattedFromTime = convertTo12HourFormat(editingExecutionData.actualFromTime);
      const formattedToTime = convertTo12HourFormat(editingExecutionData.actualToTime);

      const executionDataToSend = {
        actualSubject: toNullableString(editingExecutionData.actualSubject),
        actualFromTime: formattedFromTime || null,
        actualToTime: formattedToTime || null,
        plannedQty: sanitizeNumberForPayload(editingExecutionData.plannedQty),
        actualQty: sanitizeNumberForPayload(editingExecutionData.actualQty),
        marks: toNullableString(editingExecutionData.marks),
        yesStatus: Boolean(editingExecutionData.yesStatus),
        noStatus: Boolean(editingExecutionData.noStatus),
      };

      const response = await fetch(getApiUrl(`api/yesno/${id}/save-execution`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(executionDataToSend),
      });

      const data = await response.json();
      if (data.success) {
        // Update current item
        setYesNoList((prev) =>
          prev.map((item) => (item.id === id ? data.data : item))
        );

        // If next occurrence was created, add it to the list
        if (data.nextOccurrence && data.nextOccurrence.success) {
          setYesNoList((prev) => [data.nextOccurrence.data, ...prev]);
        }

        setEditingExecutionId(null);
        setEditingExecutionData({
          actualSubject: '',
          actualFromTime: '',
          actualToTime: '',
          plannedQty: '',
          actualQty: '',
          marks: '',
          yesStatus: false,
          noStatus: false,
        });
        alert('Execution saved successfully!');
      } else {
        alert(data.message || 'Failed to save execution');
      }
    } catch (error) {
      console.error('Error saving execution:', error);
      alert('Error saving execution');
    }
  };

  // Handle export data to Excel
  const handleExportData = async () => {
    try {
      const response = await fetch(getApiUrl('api/yesno/export/data'), {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to export data');
      }

      // Get the blob from response
      const blob = await response.blob();
      
      // Create a temporary URL for the blob
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary anchor element and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = `YesNo_Export_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('Data exported successfully!');
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export data. Please try again.');
    }
  };

  return (
    <DashboardLayout>
      {activeTab === 'planning' ? (
        /* PLANNING VIEW */
        <div className="yesno-planning-container">
          {/* Date Header */}
          <div className="yesno-date-header">
            <span className="yesno-date-label">Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
          </div>

          {/* Header */}
          <div className="yesno-planning-header">
            <div className="yesno-planning-header-left">
              <h1 className="yesno-planning-title">
                (My Yes/No)
                {(() => {
                  const parts = [user.department, user.name]
                    .map((part) => (part || '').trim())
                    .filter(Boolean);
                  return parts.length ? ` ${parts.join(' - ')}` : '';
                })()}
              </h1>
              {user.designation ? (
                <p className="yesno-planning-designation">{user.designation}</p>
              ) : null}
            </div>
            <div className="yesno-planning-actions">
              <button className="yesno-btn-bulk" onClick={() => setShowBulkUploadModal(true)}>Bulk Upload</button>
              <button
                className="yesno-btn-create"
                onClick={() => setShowCreateModal(true)}
              >
                Create Yes/No
              </button>
              <button className="yesno-btn-export" onClick={handleExportData}>📊 Export Data</button>
            </div>
          </div>

          {/* Frequency Filter Pills */}
          <div className="yesno-planning-filters">
            {frequencyFilters.map((filter) => (
              <button
                key={filter.label}
                className={`yn-freq-pill ${filterFreq === filter.label ? 'active' : ''}`}
                style={{
                  backgroundColor:
                    filterFreq === filter.label ? filter.color : '#f0f0f0',
                  color: filterFreq === filter.label ? '#fff' : '#333',
                }}
                onClick={() => setFilterFreq(filter.label)}
              >
                {filter.label}
                <span className="yn-pill-count">{filter.count}</span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="yesno-planning-search">
            <input
              type="text"
              placeholder="Search:"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="yn-search-input"
            />
          </div>

          {/* Table */}
          <div className="yesno-planning-table-wrapper">
            <table className="yesno-planning-table">
              <thead>
                <tr>
                  <th>Dep.</th>
                  <th>Subject</th>
                  <th>KRA</th>
                  <th colSpan="2" className="yn-time-header">
                    Planned
                  </th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>F</th>
                  <th>Day</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length > 0 ? (
                  filteredList.map((item, idx) => (
                    <tr key={idx}>
                      <td className="yn-dep">
                        {(item.department || 'N/A').length > 22
                          ? `${item.department.slice(0, 21)}...`
                          : item.department || 'N/A'}
                      </td>
                      <td className="yn-subject">{item.name}</td>
                      <td className="yn-kra">{item.kra || (item.description ? item.description.slice(0, 15) + '...' : '')}</td>
                      <td className="yn-time-input">
                        {editingPlannedId === item.id ? (
                          <input
                            type="time"
                            value={editingPlannedTimes.from}
                            onChange={(e) =>
                              setEditingPlannedTimes({ ...editingPlannedTimes, from: e.target.value })
                            }
                          />
                        ) : (
                          item.plannedFromTime || '08:20'
                        )}
                      </td>
                      <td className="yn-time-input">
                        {editingPlannedId === item.id ? (
                          <input
                            type="time"
                            value={editingPlannedTimes.to}
                            onChange={(e) =>
                              setEditingPlannedTimes({ ...editingPlannedTimes, to: e.target.value })
                            }
                          />
                        ) : (
                          item.plannedToTime || '10:20'
                        )}
                      </td>
                      <td className="yn-location">{item.location || 'HEAD OFFICE'}</td>
                      <td className="yn-type">{item.type || 'Reg'}</td>
                      <td className="yn-frequency">
                        <span className="yn-freq-badge">
                          {item.frequency ? item.frequency.charAt(0) : 'D'}
                        </span>
                      </td>
                      <td className="yn-day">
                        <input type="text" placeholder="D" defaultValue="D" />
                      </td>
                      <td className="yn-actions">
                        {editingPlannedId === item.id ? (
                          <>
                            <button
                              className="yn-action-save"
                              title="Save"
                              onClick={() => handleSavePlanning(item.id)}
                            >
                              ✓
                            </button>
                            <button
                              className="yn-action-cancel"
                              title="Cancel"
                              onClick={() => {
                                setEditingPlannedId(null);
                                setEditingPlannedTimes({ from: '', to: '' });
                              }}
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="yn-action-edit"
                              title="Edit Time"
                              onClick={() => {
                                setEditingPlannedId(item.id);
                                setEditingPlannedTimes({
                                  from: item.plannedFromTime || '08:20 AM',
                                  to: item.plannedToTime || '10:20 AM',
                                });
                              }}
                            >
                              ✏️
                            </button>
                            <button
                              className="yn-action-delete"
                              title="Delete"
                              onClick={() => handleDelete(item.id)}
                            >
                              🗑️
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="yn-no-data">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="yesno-planning-pagination">
            Showing 1 to {filteredList.length} of {filteredList.length} entries
          </div>

          {/* Modal */}
          <CreateYesNoModal
            open={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleModalSubmit}
            departments={departments}
          />
        </div>
      ) : (
        /* EXECUTION VIEW */
        <div className="yesno-execution-container">
          {/* Header */}
          <div className="yesno-execution-header">
            <div className="yesno-execution-header-left">
              <h1 className="yesno-execution-title">
                (Execution)
                {(() => {
                  const parts = [user.department, user.name]
                    .map((part) => (part || '').trim())
                    .filter(Boolean);
                  return parts.length ? ` ${parts.join(' - ')}` : '';
                })()}
              </h1>
              {user.designation ? (
                <p className="yesno-execution-designation">{user.designation}</p>
              ) : null}
            </div>
            <div className="yesno-exec-controls">
              <div className="yn-exec-toggles">
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Department</span>
                  <label className="yn-toggle-switch">
                    <input
                      type="checkbox"
                      checked={showDepartment}
                      onChange={(e) => setShowDepartment(e.target.checked)}
                    />
                    <span className="yn-toggle-slider"></span>
                  </label>
                </div>
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Location</span>
                  <label className="yn-toggle-switch">
                    <input
                      type="checkbox"
                      checked={showLocation}
                      onChange={(e) => setShowLocation(e.target.checked)}
                    />
                    <span className="yn-toggle-slider"></span>
                  </label>
                </div>
              </div>
              <button className="yn-exec-import-btn">
                📥 Import Yes/No Request
              </button>
              <button
                className="yn-exec-share-btn"
                onClick={handleExportData}
                title="Export current data"
              >
                ⬇ Export
              </button>
            </div>
          </div>

          {/* Current Date Summary */}
          <div
            className={`yn-collapsible-header ${isTodayExpanded ? 'expanded' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => setIsTodayExpanded((prev) => !prev)}
            onKeyDown={(event) => handleToggleKeyPress(event, setIsTodayExpanded)}
            aria-expanded={isTodayExpanded}
            aria-controls="yn-today-section"
          >
            <div className="yn-date-info">
              <span className="yn-date">{todayDisplayLabel}</span>
              <span className="yn-count">({filteredList.length})</span>
              <span className="yn-planned-hrs">
                | Total Planned Hrs: {formatDuration(calculateTotalPlannedHours())} (approx) |
              </span>
              <span className="yn-actual-hrs">
                Total Actual Hrs: {formatDuration(calculateTotalActualHours())} (approx)
              </span>
            </div>
            <span className="yn-collapse-icon" aria-hidden="true">&gt;</span>
          </div>

          {/* Current Date Execution Table */}
          {isTodayExpanded && (
            <div className="yn-exec-section" id="yn-today-section">
              <h3 className="yn-exec-section-title">Current Date</h3>
              <div className="yn-exec-table-wrapper">
                <table className="yn-exec-table">
                <thead>
                  <tr>
                    {showDepartment && <th>Department</th>}
                    {showLocation && <th>Location</th>}
                    <th>Planned Subject</th>
                    <th>Actual Subject</th>
                    <th>F</th>
                    <th colSpan="2">Planned Time</th>
                    <th colSpan="2">Actual Time</th>
                    <th colSpan="3">Qty</th>
                    <th>Remarks</th>
                    <th>Action</th>
                  </tr>
                  <tr>
                    {showDepartment && <th></th>}
                    {showLocation && <th></th>}
                    <th colSpan="3"></th>
                    <th>From time</th>
                    <th>To time</th>
                    <th>From time</th>
                    <th>To time</th>
                    <th>P</th>
                    <th>A</th>
                    <th>Diff</th>
                    <th colSpan="2"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.length > 0 ? (
                    filteredList.map((item, idx) => (
                      <tr key={idx}>
                        {showDepartment && <td className="yn-exec-department">{item.department || 'N/A'}</td>}
                        {showLocation && <td className="yn-exec-location">{item.location || 'HEAD OFFICE'}</td>}
                        <td className="yn-exec-planned-subject">{item.name}</td>
                        <td className="yn-exec-actual-subject">
                        {editingExecutionId === item.id ? (
                          <input
                            type="text"
                            placeholder="Actual Subject"
                            value={editingExecutionData.actualSubject}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualSubject: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualSubject || '--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-frequency">
                        <span className="yn-freq-badge-exec">
                          {item.frequency ? item.frequency.charAt(0) : 'D'}
                        </span>
                      </td>
                      <td className="yn-exec-time-input">
                        <input
                          type="text"
                          placeholder="08:20"
                          defaultValue={item.plannedFromTime ? item.plannedFromTime.split(' ')[0] : '08:20'}
                          disabled
                        />
                      </td>
                      <td className="yn-exec-time-input">
                        <input
                          type="text"
                          placeholder="10:20"
                          defaultValue={item.plannedToTime ? item.plannedToTime.split(' ')[0] : '10:20'}
                          disabled
                        />
                      </td>
                                            <td className="yn-exec-actual-input">
                        {editingExecutionId === item.id ? (
                          <input
                            type="time"
                            value={editingExecutionData.actualFromTime}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualFromTime: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualFromTime || '--:--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-actual-input">
                        {editingExecutionId === item.id ? (
                          <input
                            type="time"
                            value={editingExecutionData.actualToTime}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualToTime: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualToTime || '--:--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-qty">
                        {editingExecutionId === item.id ? (
                          <input
                            type="number"
                            placeholder="Planned"
                            value={editingExecutionData.plannedQty}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                plannedQty: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.plannedQty || '-'
                        )}
                      </td>
                      <td className="yn-exec-qty">
                        {editingExecutionId === item.id ? (
                          <input
                            type="number"
                            placeholder="Actual"
                            value={editingExecutionData.actualQty}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualQty: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.actualQty || '-'
                        )}
                      </td>
                      <td className="yn-exec-qty">{item.qtyDifference || '-'}</td>
                      <td className="yn-exec-marks">
                        {editingExecutionId === item.id ? (
                          <input
                            type="text"
                            placeholder="Remarks"
                            value={editingExecutionData.marks}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                marks: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.marks || '-'
                        )}
                      </td>
                      <td className="yn-exec-action">
                        {editingExecutionId === item.id ? (
                          <>
                            <button 
                              className="yn-yes-btn"
                              onClick={() => {
                                setRemarksData({
                                  remarks: '',
                                  yesNoId: item.id,
                                  yesStatus: true,
                                  noStatus: false,
                                });
                                setShowRemarksModal(true);
                              }}
                              style={{ backgroundColor: editingExecutionData.yesStatus ? '#4CAF50' : '#ccc' }}
                            >
                              Yes
                            </button>
                            <button 
                              className="yn-no-btn"
                              onClick={() => {
                                setRemarksData({
                                  remarks: '',
                                  yesNoId: item.id,
                                  yesStatus: false,
                                  noStatus: true,
                                });
                                setShowRemarksModal(true);
                              }}
                              style={{ backgroundColor: editingExecutionData.noStatus ? '#f44336' : '#ccc' }}
                            >
                              No
                            </button>
                            <button 
                              className="yn-view-remarks-btn"
                              onClick={() => setViewRemarksData(item)}
                              title="View Details"
                            >
                              👁️
                            </button>
                          </>
                        ) : (
                          <>
                            <span>
                              {item.yesStatus ? '✓ Yes' : item.noStatus ? '✗ No' : '-'}
                            </span>
                            {(item.yesStatus || item.noStatus) && (
                              <button 
                                className="yn-view-remarks-btn"
                                onClick={() => setViewRemarksData(item)}
                                title="View Remarks"
                              >
                                👁️
                              </button>
                            )}
                          </>
                        )}
                      </td>
                      <td className="yn-exec-arrow">
                        {editingExecutionId === item.id ? (
                          <>
                            <button onClick={() => handleSaveExecution(item.id)} title="Save">✓</button>
                            <button
                              onClick={() => {
                                setEditingExecutionId(null);
                                setEditingExecutionData({
                                  actualSubject: '',
                                  actualFromTime: '',
                                  actualToTime: '',
                                  plannedQty: '',
                                  actualQty: '',
                                  marks: '',
                                  yesStatus: false,
                                  noStatus: false,
                                });
                              }}
                              title="Cancel"
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingExecutionId(item.id);
                              setEditingExecutionData({
                                actualSubject: item.actualSubject || '',
                                actualFromTime: convertTo24HourFormat(item.actualFromTime) || '',
                                actualToTime: convertTo24HourFormat(item.actualToTime) || '',
                                plannedQty: normalizeNumberInputValue(item.plannedQty),
                                actualQty: normalizeNumberInputValue(item.actualQty),
                                marks: item.marks ? item.marks.toString() : '',
                                yesStatus: Boolean(item.yesStatus),
                                noStatus: Boolean(item.noStatus),
                              });
                            }}
                            title="Edit"
                          >
                            ✏️
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="15" className="yn-no-data">
                      No data available for today
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

          {/* Past Yes/No Section */}
          {filteredPastList.length > 0 && (
            <>
              <div
                className={`yn-collapsible-header yn-collapsible-header--past ${isPastExpanded ? 'expanded' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => setIsPastExpanded((prev) => !prev)}
                onKeyDown={(event) => handleToggleKeyPress(event, setIsPastExpanded)}
                aria-expanded={isPastExpanded}
                aria-controls="yn-past-section"
              >
                <div className="yn-date-info">
                  <span className="yn-date">Past Tasks</span>
                  <span className="yn-count">({filteredPastList.length})</span>
                  <span className="yn-last-days-note">*showing tasks from last 4 days</span>
                </div>
                <span className="yn-collapse-icon" aria-hidden="true">&gt;</span>
              </div>
              {isPastExpanded && (
                <div className="yn-exec-section" id="yn-past-section">
                  <h3 className="yn-exec-section-title">Past Yes/No</h3>
                  <div className="yn-exec-table-wrapper">
                    <table className="yn-exec-table">
                      <thead>
                        <tr>
                          {showDepartment && <th>Department</th>}
                          {showLocation && <th>Location</th>}
                          <th>Planned Subject</th>
                          <th>Actual Subject</th>
                          <th>F</th>
                          <th colSpan="2">Planned Time</th>
                          <th colSpan="2">Actual Time</th>
                          <th colSpan="3">Qty</th>
                          <th>Marks</th>
                          <th>Action</th>
                        </tr>
                        <tr>
                          {showDepartment && <th></th>}
                          {showLocation && <th></th>}
                          <th colSpan="3"></th>
                          <th>From time</th>
                          <th>To time</th>
                          <th>From time</th>
                          <th>To time</th>
                          <th>P</th>
                          <th>A</th>
                          <th>Diff</th>
                          <th colSpan="2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPastList.map((item, idx) => (
                          <tr key={idx}>
                            {showDepartment && <td className="yn-exec-department">{item.department || 'N/A'}</td>}
                            {showLocation && <td className="yn-exec-location">{item.location || 'HEAD OFFICE'}</td>}
                            <td className="yn-exec-planned-subject">{item.name}</td>
                            <td className="yn-exec-actual-subject">
                              {editingExecutionId === item.id ? (
                                <input
                                  type="text"
                                  placeholder="Subject"
                                  value={editingExecutionData.actualSubject}
                                  onChange={(e) =>
                                    setEditingExecutionData({
                                      ...editingExecutionData,
                                      actualSubject: e.target.value,
                                    })
                                  }
                                />
                              ) : (
                                item.actualSubject || '-'
                              )}
                            </td>
                            <td className="yn-exec-frequency">
                              <span className="yn-freq-badge">{item.frequency ? item.frequency.charAt(0) : 'D'}</span>
                            </td>
                            <td className="yn-exec-time-input">
                              <input
                                type="text"
                                placeholder="08:20"
                                defaultValue={item.plannedFromTime ? item.plannedFromTime.split(' ')[0] : '08:20'}
                                disabled
                              />
                            </td>
                            <td className="yn-exec-time-input">
                              <input
                                type="text"
                                placeholder="10:20"
                                defaultValue={item.plannedToTime ? item.plannedToTime.split(' ')[0] : '10:20'}
                                disabled
                              />
                            </td>
                            <td className="yn-exec-actual-input">
                              <span>{item.actualFromTime || '--:--'}</span>
                            </td>
                            <td className="yn-exec-actual-input">
                              <span>{item.actualToTime || '--:--'}</span>
                            </td>
                            <td className="yn-exec-qty">{item.plannedQty || '-'}</td>
                            <td className="yn-exec-qty">{item.actualQty || '-'}</td>
                            <td className="yn-exec-qty">{item.qtyDifference || '-'}</td>
                            <td className="yn-exec-marks">{item.marks || '-'}</td>
                            <td className="yn-exec-action">
                              <span>{item.yesStatus ? '✓ Yes' : item.noStatus ? '✗ No' : '-'}</span>
                              {(item.yesStatus || item.noStatus) && (
                                <button
                                  className="yn-view-remarks-btn"
                                  onClick={() => setViewRemarksData(item)}
                                  title="View Remarks"
                                >
                                  👁️
                                </button>
                              )}
                            </td>
                            <td className="yn-exec-arrow">
                              <button
                                onClick={() => {
                                  setEditingExecutionId(item.id);
                                  setEditingExecutionData({
                                    actualSubject: item.actualSubject || '',
                                    actualFromTime: convertTo24HourFormat(item.actualFromTime) || '',
                                    actualToTime: convertTo24HourFormat(item.actualToTime) || '',
                                    plannedQty: normalizeNumberInputValue(item.plannedQty),
                                    actualQty: normalizeNumberInputValue(item.actualQty),
                                    marks: item.marks ? item.marks.toString() : '',
                                    yesStatus: Boolean(item.yesStatus),
                                    noStatus: Boolean(item.noStatus),
                                  });
                                }}
                                title="Edit"
                              >
                                ✏️
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

        </div>
      )}

      {/* Modals - Outside of planning/execution conditional so they're always accessible */}
      {/* Modal */}
      <CreateYesNoModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleModalSubmit}
        departments={departments}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadYesNoModal
        open={showBulkUploadModal}
        onClose={() => setShowBulkUploadModal(false)}
        onBulkUploadSuccess={() => fetchYesNoList()}
      />

      {/* Remarks Modal */}
      {showRemarksModal && (
        <div className="yn-remarks-overlay" onClick={() => setShowRemarksModal(false)}>
          <div className="yn-remarks-modal" onClick={(e) => e.stopPropagation()}>
            <div className="yn-remarks-header">
              <h3>[{remarksData.yesStatus ? 'YES' : 'NO'}] - Add Remarks</h3>
              <button className="yn-remarks-close" onClick={() => setShowRemarksModal(false)}>✕</button>
            </div>
            <div className="yn-remarks-body">
              <div className="yn-remarks-field">
                <label>Remarks <span className="yn-required">(min. 50 characters required)</span></label>
                <textarea
                  className="yn-remarks-textarea"
                  placeholder="Add Remarks"
                  value={remarksData.remarks}
                  onChange={(e) => setRemarksData({ ...remarksData, remarks: e.target.value })}
                  rows="6"
                />
                <div className="yn-remarks-counter">Characters entered: {remarksData.remarks.length}</div>
              </div>
            </div>
            <div className="yn-remarks-footer">
              <button
                className="yn-remarks-cancel"
                onClick={() => setShowRemarksModal(false)}
              >
                Cancel
              </button>
              <button
                className="yn-remarks-submit"
                onClick={() => {
                  if (remarksData.remarks.length < 50) {
                    alert('Please enter at least 50 characters');
                    return;
                  }
                  // Update the execution data with remarks
                  setEditingExecutionData({
                    ...editingExecutionData,
                    yesStatus: remarksData.yesStatus,
                    noStatus: remarksData.noStatus,
                    marks: remarksData.remarks,
                  });
                  setShowRemarksModal(false);
                }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Remarks Modal */}
      {viewRemarksData && (
        <div className="yn-remarks-overlay" onClick={() => setViewRemarksData(null)}>
          <div className="yn-remarks-modal yn-view-remarks-modal" onClick={(e) => e.stopPropagation()}>
            <div className="yn-remarks-header">
              <h3>[{viewRemarksData.yesStatus ? 'YES' : 'NO'}] - View Details</h3>
              <button className="yn-remarks-close" onClick={() => setViewRemarksData(null)}>✕</button>
            </div>
            <div className="yn-remarks-body">
              <div className="yn-view-field">
                <label>Subject:</label>
                <span>{viewRemarksData.actualSubject || '-'}</span>
              </div>
              <div className="yn-view-field">
                <label>Actual Time:</label>
                <span>{viewRemarksData.actualFromTime || '--:--'} - {viewRemarksData.actualToTime || '--:--'}</span>
              </div>
              <div className="yn-view-field">
                <label>Quantity:</label>
                <span>Planned: {viewRemarksData.plannedQty || '-'} | Actual: {viewRemarksData.actualQty || '-'} | Diff: {viewRemarksData.qtyDifference || '-'}</span>
              </div>
              <div className="yn-view-field">
                <label>Remarks:</label>
                <div className="yn-remarks-display">{viewRemarksData.marks || 'No remarks'}</div>
              </div>
            </div>
            <div className="yn-remarks-footer">
              <button 
                className="yn-remarks-cancel"
                onClick={() => setViewRemarksData(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default YesNo;
