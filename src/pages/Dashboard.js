// src/pages/Dashboard.js
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList,
  Area, AreaChart} from 'recharts';
import { FaSearch, FaSync } from 'react-icons/fa';
import './Dashboard.css';
import DashboardLayout from '../layouts/DashboardLayout';

// Mock data for summary cards
const statusSummary = [
  { label: 'Pending', value: 20, color: '#a285e4' },
  { label: 'Planned', value: 0, color: '#3b8beb' },
  { label: 'Delegate', value: 0, color: '#ffb325' },
  { label: 'WIP', value: 13, color: '#ff9999' },
  { label: 'Completed', value: 43, color: '#4ad24a' },
  { label: 'Overaging', value: 0, color: '#f09be0' },
];

// Mock data for main Task Status chart
const taskStatusData = [
  { month: 'Jan-25', Pending: 3, Planned: 0, Delegate: 0, WIP: 1, Completed: 6, Overaging: 0, Reopen: 0 },
  { month: 'Feb-25', Pending: 2, Planned: 0, Delegate: 0, WIP: 2, Completed: 7, Overaging: 0, Reopen: 0 },
  { month: 'Mar-25', Pending: 4, Planned: 0, Delegate: 0, WIP: 1, Completed: 5, Overaging: 0, Reopen: 0 },
  { month: 'Apr-25', Pending: 2, Planned: 0, Delegate: 0, WIP: 3, Completed: 7, Overaging: 0, Reopen: 0 },
  { month: 'May-25', Pending: 1, Planned: 0, Delegate: 0, WIP: 2, Completed: 9, Overaging: 0, Reopen: 0 },
  { month: 'Jun-25', Pending: 3, Planned: 0, Delegate: 0, WIP: 1, Completed: 5, Overaging: 0, Reopen: 0 },
  { month: 'Jul-25', Pending: 5, Planned: 0, Delegate: 0, WIP: 3, Completed: 4, Overaging: 0, Reopen: 0 },
];

// Mock data for department-wise charts
const deptPending = [
  { dept: 'Dept A', value: 0 },
];
const deptWIP = [
  { dept: 'Dept A', value: 0 },
];
const deptCompleted = [
  { dept: 'BUYING & MERCHANDISE...', value: 5 },
];

const mainChartMargin = { top: 20, right: 30, left: 0, bottom: 0 };
const deptChartMargin = { left: 20 };

const MainTaskStatusChart = React.memo(({ data }) => (
  <ResponsiveContainer width="100%" height={320}>
    <AreaChart data={data} margin={mainChartMargin}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="month" />
      <YAxis />
      <Tooltip />
      <Legend iconType="circle" />
      <Area type="monotone" dataKey="Completed" stroke="#7be7a7" fill="#d6fbe7" fillOpacity={0.5} dot={{ r: 6, fill: '#7be7a7', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
      <Area type="monotone" dataKey="Delegate" stroke="#ffe29e" fill="#fff7d6" fillOpacity={0.5} dot={{ r: 6, fill: '#ffe29e', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
      <Area type="monotone" dataKey="Overaging" stroke="#f7b6d2" fill="#fde6ef" fillOpacity={0.5} dot={{ r: 6, fill: '#f7b6d2', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
      <Area type="monotone" dataKey="Pending" stroke="#b3b7f7" fill="#e6e8fd" fillOpacity={0.5} dot={{ r: 6, fill: '#b3b7f7', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
      <Area type="monotone" dataKey="Planned" stroke="#b3f7f7" fill="#e6fafd" fillOpacity={0.5} dot={{ r: 6, fill: '#b3f7f7', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
      <Area type="monotone" dataKey="WIP" stroke="#ffe29e" fill="#fff7d6" fillOpacity={0.5} dot={{ r: 6, fill: '#ffe29e', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 8 }} />
    </AreaChart>
  </ResponsiveContainer>
));

const DeptBarChart = React.memo(({ data, color, label }) => (
  <ResponsiveContainer width="100%" height={120}>
    <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
      <XAxis type="number" hide />
      <YAxis dataKey="dept" type="category" width={120} tick={{ fontWeight: 600, fontSize: 16 }} />
      <Tooltip />
      <Bar
        dataKey="value"
        fill={color}
        radius={[8, 8, 8, 8]}
        isAnimationActive={true}
        animationDuration={900}
      >
        <LabelList dataKey="value" position="right" style={{ fontWeight: 700, fontSize: 18, fill: "#222" }} />
      </Bar>
    </BarChart>
  </ResponsiveContainer>
));

const FilterBar = React.memo(() => (
  <div className="dashboard-filter-bar">
    <input type="date" className="dashboard-date-input" placeholder="From Date" />
    <input type="date" className="dashboard-date-input" placeholder="To Date" />
    <select className="dashboard-select"><option>Department: None</option></select>
    <select className="dashboard-select"><option>Task: None</option></select>
    <select className="dashboard-select"><option>Employee: None</option></select>
    <button className="dashboard-filter-btn"><FaSearch /></button>
    <button className="dashboard-reset-btn"><FaSync /></button>
  </div>
));

const StatusSummaryCards = React.memo(({ summary }) => (
  <div className="dashboard-status-cards">
    {summary.map((s) => (
      <div key={s.label} className="dashboard-status-card" style={{ background: s.color }}>
        <span className="dashboard-status-label">{s.label}</span>
        <span className="dashboard-status-value">{s.value}</span>
      </div>
    ))}
  </div>
));

const DeptChartContainer = React.memo(({ title, children }) => (
  <div className="dashboard-dept-chart">
    <h4>{title}</h4>
    {children}
  </div>
));

const Dashboard = () => {
  // Memoize data to avoid unnecessary re-renders
  const mainData = useMemo(() => taskStatusData, []);
  const pendingData = useMemo(() => deptPending, []);
  const wipData = useMemo(() => deptWIP, []);
  const completedData = useMemo(() => deptCompleted, []);

  // V loader state
  const [showLoader, setShowLoader] = useState(true);
  const [showCharts, setShowCharts] = useState(false);

  useEffect(() => {
    // Only show charts after loader is hidden
    if (!showLoader) {
      const timer = setTimeout(() => setShowCharts(true), 150);
      return () => clearTimeout(timer);
    } else {
      setShowCharts(false);
    }
  }, [showLoader]);

  useEffect(() => {
    const timer = setTimeout(() => setShowLoader(false), 1200); // slightly faster loader
    return () => clearTimeout(timer);
  }, []);

  return (
    <DashboardLayout>
      <div className="dashboard-container">
        {showLoader && (
          <div className="v-loader-overlay">
            <svg className="v-loader-svg v-loader-animate" width="120" height="120" viewBox="0 0 120 120">
              <defs>
                <linearGradient id="v-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e30613" stopOpacity="1" />
                  <stop offset="50%" stopColor="#ff4757" stopOpacity="1" />
                  <stop offset="100%" stopColor="#e30613" stopOpacity="1" />
                </linearGradient>
                <filter id="v-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e30613" floodOpacity="0.3" />
                  <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#e30613" floodOpacity="0.15" />
                </filter>
              </defs>
              <g className="v-loader-glow">
                <path
                  className="v-loader-path"
                  d="M 35 40 L 60 80 L 85 40"
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  filter="url(#v-glow)"
                />
              </g>
              {/* Background circle for depth */}
              <circle
                cx="60"
                cy="60"
                r="45"
                fill="none"
                stroke="rgba(227, 6, 19, 0.1)"
                strokeWidth="2"
                strokeDasharray="5,5"
                opacity="0.6"
              />
            </svg>
          </div>
        )}
        {/* Filter Bar */}
        {!showLoader && <FilterBar />}
        {/* Status Summary Cards */}
        {!showLoader && <StatusSummaryCards summary={statusSummary} />}
        {/* Main Task Status Chart */}
        {!showLoader && <h3>Task Status</h3>}
        {showCharts && <div style={{ transition: 'opacity 0.3s', opacity: showCharts ? 1 : 0 }}><MainTaskStatusChart data={mainData} /></div>}
        {/* Department Wise Charts */}
        {showCharts && <DeptChartContainer title="Department Wise Pending Task">
          <DeptBarChart data={pendingData} color="#a285e4" />
        </DeptChartContainer>}
        {showCharts && <DeptChartContainer title="Department Wise WIP Task">
          <DeptBarChart data={wipData} color="#ff9933" />
        </DeptChartContainer>}
        {showCharts && <DeptChartContainer title="Department Wise Completed Task">
          <DeptBarChart data={completedData} color="#4ad24a" label={{ position: 'right' }} />
        </DeptChartContainer>}
      </div>
    </DashboardLayout>
  );
};

export default React.memo(Dashboard);