import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import MobileMenuToggle from '../components/MobileMenuToggle';
import NotificationIcon from '../components/NotificationIcon';
import NotificationsModal from '../components/NotificationsModal';
// Provider moved to App level to avoid double wrapping and import issues
import './DashboardLayout.css';

const DashboardLayout = ({ children, modalOpen }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth <= 768) {
        setSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
      <div className="dashboard-layout">
        <MobileMenuToggle onClick={toggleSidebar} isOpen={sidebarOpen} />
        <Sidebar 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen}
          isMobile={isMobile}
        />
        <main className={`main-content${sidebarOpen ? ' sidebar-open' : ' sidebar-collapsed'}`}>
          {children}
        </main>
        {isMobile && sidebarOpen && (
          <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />
        )}
        {!modalOpen && <NotificationIcon />}
        <NotificationsModal />
      </div>
  );
};

export default DashboardLayout; 