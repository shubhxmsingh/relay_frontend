import React, { useRef, useEffect, useContext } from 'react';
import { FaBell } from 'react-icons/fa';
import { gsap } from 'gsap';
import { NotificationsContext } from '../context/NotificationsContext';

const NotificationIcon = () => {
  const iconRef = useRef(null);
  const btnRef = useRef(null);
  const { unreadCount, openModal } = useContext(NotificationsContext);

  useEffect(() => {
    if (iconRef.current) {
      gsap.fromTo(
        iconRef.current,
        { y: -8 },
        { y: 0, duration: 0.7, ease: 'bounce.out' }
      );
    }
  }, []);

  // Pulse on hover
  useEffect(() => {
    if (!btnRef.current) return;
    const el = btnRef.current;
    const handleMouseEnter = () => {
      gsap.to(el, { scale: 1.12, boxShadow: '0 4px 18px rgba(25,118,210,0.18)', duration: 0.25 });
    };
    const handleMouseLeave = () => {
      gsap.to(el, { scale: 1, boxShadow: '0 2px 8px rgba(0,0,0,0.12)', duration: 0.25 });
    };
    el.addEventListener('mouseenter', handleMouseEnter);
    el.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      el.removeEventListener('mouseenter', handleMouseEnter);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={btnRef}
        style={{
          position: 'fixed',
          bottom: 32,
          right: 32,
          zIndex: 2000,
          background: 'linear-gradient(135deg, #e3f0ff 0%, #ffffff 100%)',
          borderRadius: '50%',
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          width: 60,
          height: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2.5px solid #1976d2',
          cursor: 'pointer',
          transition: 'box-shadow 0.2s, transform 0.2s',
        }}
        onClick={() => openModal()}
      >
        <FaBell ref={iconRef} size={28} color="#1976d2" />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              background: 'linear-gradient(135deg, #ff1744 0%, #ff5252 100%)',
              color: '#fff',
              borderRadius: '50%',
              minWidth: 20,
              height: 20,
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 1px 6px rgba(255,23,68,0.18)',
              border: '2px solid #fff',
              padding: '0 5px',
            }}
          >
            {unreadCount}
          </span>
        )}
      </div>
    </>
  );
};

export default NotificationIcon; 