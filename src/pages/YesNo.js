import React from "react";
import "./YesNo.css";
import DashboardLayout from "../layouts/DashboardLayout";

const YesNo = () => {
  const yesNoTableData = [
    {
      date: '2025-07-02',
      plannedSubject: 'YES/NO -UPDATE/REVIEW',
      actualSubject: 'YES/NO -UPDATE/REVIEW',
      plannedStart: '08:20',
      plannedEnd: '10:20',
      actualStart: '08:30 AM',
      actualEnd: '09:30 AM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'MOTHER DASHBOARD-UPDATE/REVIEW',
      actualSubject: 'MOTHER DASHBOARD-UPD.',
      plannedStart: '10:20',
      plannedEnd: '10:50',
      actualStart: '09:30 AM',
      actualEnd: '11:00 AM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'GAP REPORT-UPDATE/REVIEW',
      actualSubject: 'SOUTH INDIAN PRESENTATI',
      plannedStart: '10:50',
      plannedEnd: '11:50',
      actualStart: '11:00 AM',
      actualEnd: '12:00 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'RESOLUTION TRACKER - UPDATE/REVIEW',
      actualSubject: 'WORKING ON KIDS AUTO A',
      plannedStart: '11:50',
      plannedEnd: '12:00',
      actualStart: '12:45 PM',
      actualEnd: '03:00 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'TASK TRACKER - UPDATE/REVIEW',
      actualSubject: 'MEETING WITH CEO COMMI',
      plannedStart: '12:45',
      plannedEnd: '14:00',
      actualStart: '03:00 PM',
      actualEnd: '03:45 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'PROJECT TRACKER - UPDATE/REVIEW',
      actualSubject: 'KIDS MONTHLY SCORECAR',
      plannedStart: '14:00',
      plannedEnd: '14:50',
      actualStart: '04:00 PM',
      actualEnd: '04:30 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'MOTHER DASHBOARD-UPDATE/REVIEW',
      actualSubject: 'MOTHER DASHBOARD-UPD.',
      plannedStart: '10:20',
      plannedEnd: '10:50',
      actualStart: '09:30 AM',
      actualEnd: '11:00 AM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'YES/NO -UPDATE/REVIEW',
      actualSubject: 'YES/NO -UPDATE/REVIEW',
      plannedStart: '08:20',
      plannedEnd: '10:20',
      actualStart: '08:30 AM',
      actualEnd: '09:30 AM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'TASK TRACKER - UPDATE/REVIEW',
      actualSubject: 'MEETING WITH CEO COMMI',
      plannedStart: '12:45',
      plannedEnd: '14:00',
      actualStart: '03:00 PM',
      actualEnd: '03:45 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'RESOLUTION TRACKER - UPDATE/REVIEW',
      actualSubject: 'WORKING ON KIDS AUTO A',
      plannedStart: '11:50',
      plannedEnd: '12:00',
      actualStart: '12:45 PM',
      actualEnd: '03:00 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'TASK TRACKER - UPDATE/REVIEW',
      actualSubject: 'MEETING WITH CEO COMMI',
      plannedStart: '12:45',
      plannedEnd: '14:00',
      actualStart: '03:00 PM',
      actualEnd: '03:45 PM',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ISSUE TRACKER - UPDATE/REVIEW',
      actualSubject: 'Select',
      plannedStart: '14:50',
      plannedEnd: '15:20',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'TRAINING CONTENT - REVIEW',
      actualSubject: 'Select',
      plannedStart: '15:20',
      plannedEnd: '15:40',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ALL REPORT AUTOMATION - UPDATE/REVIEW',
      actualSubject: 'Select',
      plannedStart: '15:40',
      plannedEnd: '16:20',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'MISC',
      actualSubject: 'Select',
      plannedStart: '16:20',
      plannedEnd: '17:00',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ALLOCATED TASK BY HOD',
      actualSubject: 'Select',
      plannedStart: 'NA',
      plannedEnd: 'NA',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ISSUE TRACKER - UPDATE/REVIEW',
      actualSubject: 'Select',
      plannedStart: '14:50',
      plannedEnd: '15:20',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'TRAINING CONTENT - REVIEW',
      actualSubject: 'Select',
      plannedStart: '15:20',
      plannedEnd: '15:40',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ALL REPORT AUTOMATION - UPDATE/REVIEW',
      actualSubject: 'Select',
      plannedStart: '15:40',
      plannedEnd: '16:20',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'MISC',
      actualSubject: 'Select',
      plannedStart: '16:20',
      plannedEnd: '17:00',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
    {
      date: '2025-07-02',
      plannedSubject: 'ALLOCATED TASK BY HOD',
      actualSubject: 'Select',
      plannedStart: 'NA',
      plannedEnd: 'NA',
      actualStart: '',
      actualEnd: '',
      qtyP: '',
      qtyA: '',
      qtyDiff: '',
      marks: '',
      action: 'edit',
      yesNo: null,
    },
  ];
  return (
    <DashboardLayout>
      <div className="yesno-topbar">
        <span className="yesno-title">
          <b>(Execution)</b> BUYING & MERCHANDISING-RACHIT GARG
        </span>
        <div className="yesno-toggles">
          <label className="yesno-toggle-label">
            Dep Hide
            <input type="checkbox" className="yesno-toggle" />
          </label>
          <label className="yesno-toggle-label">
            Dep Show
          </label>
          <span className="yesno-divider">|</span>
          <label className="yesno-toggle-label">
            Sub-Dep Hide
            <input type="checkbox" className="yesno-toggle" />
          </label>
          <label className="yesno-toggle-label">
            Sub-Dep Show
          </label>
          <span className="yesno-divider">|</span>
          <label className="yesno-toggle-label">
            Loc Hide
            <input type="checkbox" className="yesno-toggle" />
          </label>
          <label className="yesno-toggle-label">
            Loc Show
          </label>
        </div>
        <button className="yesno-import-btn">
          Import Yes/No Request
          <span className="yesno-notification">0</span>
        </button>
        <button className="yesno-print-btn" title="Print">
          {/* SVG Print Icon */}
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="5" y="13" width="10" height="5" rx="1" fill="#444"/>
            <rect x="3" y="3" width="14" height="8" rx="2" stroke="#444" strokeWidth="1.5" fill="none"/>
            <rect x="7" y="1" width="6" height="4" rx="1" fill="#bbb" stroke="#444" strokeWidth="1"/>
            <circle cx="15.5" cy="8.5" r="1" fill="#444"/>
          </svg>
        </button>
      </div>
      <div className="yesno-top-summary-bar">
        <span className="yesno-top-summary-date">03-07-2025</span>
        <span className="yesno-top-summary-count">(11)</span>
        <span className="yesno-top-summary-hours">[ Total Planned Hrs: 7h 55m (approx) ]</span>
        <span className="yesno-top-summary-hours">[ Total Actual Hrs: 7h 30m (approx) ]</span>
        <span className="yesno-top-summary-mtd"><b>MTD Attendance count: 2</b></span>
        <span className="yesno-top-summary-mtd"><b>MTD Yes/No count: 2</b></span>
      </div>
      <div className="yesno-table-section">
        <div className="yesno-table-header-row">
          <span className="yesno-header-blue">Last 4 Days' Tasks</span>
          <span className="yesno-header-count">(44)</span>
          <span className="yesno-header-orange">*showing task of last 4 days only</span>
        </div>
        <div className="yesno-table-wrapper">
          <table className="yesno-table">
            <thead>
              <tr>
                <th rowSpan="2">Date</th>
                <th rowSpan="2">Planned Subject</th>
                <th rowSpan="2">Actual Subject</th>
                <th colSpan="2" className="time-header">Planned Time</th>
                <th colSpan="2" className="time-header">Actual Time</th>
                <th colSpan="3" className="qty-header-cell">Qty</th>
                <th rowSpan="2">Marks</th>
                <th rowSpan="2">Action</th>
              </tr>
              <tr>
                <th className="time-subheader">Start Time</th>
                <th className="time-subheader">End Time</th>
                <th className="time-subheader">Start Time</th>
                <th className="time-subheader">End Time</th>
                <th className="qty-subheader-cell">P</th>
                <th className="qty-subheader-cell">A</th>
                <th className="qty-subheader-cell">Diff</th>
              </tr>
            </thead>
            <tbody>
              {yesNoTableData.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.date}</td>
                  <td>{row.plannedSubject}</td>
                  <td>{row.actualSubject}</td>
                  <td>{row.plannedStart}</td>
                  <td>{row.plannedEnd}</td>
                  <td>{row.actualStart}</td>
                  <td>{row.actualEnd}</td>
                  <td>{row.qtyP}</td>
                  <td>{row.qtyA}</td>
                  <td>{row.qtyDiff}</td>
                  <td>{row.marks}</td>
                  <td>
                    <button className="yesno-action-btn" title="Edit">
                      {/* Simple outlined pencil icon */}
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2356c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 20h9"/>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                      </svg>
                    </button>
                    <button className="yesno-action-btn" title="Go">
                      <svg width="16" height="16" fill="none" stroke="#1976d2" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                    {(idx >= 6) && (
                      <>
                        <button className="yesno-yes-btn">Yes</button>
                        <button className="yesno-no-btn">No</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default YesNo;
