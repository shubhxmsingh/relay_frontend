import React, { useRef, useEffect, useState } from 'react';
import { FaBell, FaRegCheckCircle, FaRegClipboard } from 'react-icons/fa';
import { gsap } from 'gsap';

const NotificationIcon = () => {
  const iconRef = useRef(null);
  const btnRef = useRef(null);
  const dropdownRef = useRef(null);
  const optionRefs = [useRef(null), useRef(null)];
  const notificationCount = 3; // Example count
  const [dropdownOpen, setDropdownOpen] = useState(false);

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

  // Modern dropdown animation
  useEffect(() => {
    if (dropdownOpen && dropdownRef.current) {
      const tl = gsap.timeline();
      tl.fromTo(
        dropdownRef.current,
        { y: 30, scale: 0.85, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.38, ease: 'elastic.out(1, 0.6)' }
      );
      tl.fromTo(
        optionRefs.map(ref => ref.current),
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.32, stagger: 0.08, ease: 'back.out(1.7)' },
        '-=0.18'
      );
    }
  }, [dropdownOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClick = (e) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [dropdownOpen]);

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
        onClick={() => setDropdownOpen((open) => !open)}
      >
        <FaBell ref={iconRef} size={28} color="#1976d2" />
        {notificationCount > 0 && (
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
            {notificationCount}
          </span>
        )}
      </div>
      {dropdownOpen && (
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            bottom: 100,
            right: 32,
            zIndex: 2100,
            background: '#fff',
            borderRadius: 16,
            boxShadow: '0 4px 24px rgba(0,0,0,0.13)',
            minWidth: 64,
            padding: '10px 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <button
            ref={optionRefs[0]}
            style={{
              background: 'none',
              border: 'none',
              outline: 'none',
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 2,
              cursor: 'pointer',
              transition: 'background 0.18s',
              fontSize: 26,
              color: '#7c5cff',
            }}
            onMouseOver={e => (e.currentTarget.style.background = '#f3f0ff')}
            onMouseOut={e => (e.currentTarget.style.background = 'none')}
          >
            <FaRegCheckCircle />
          </button>
          <button
            ref={optionRefs[1]}
            style={{
              background: 'none',
              border: 'none',
              outline: 'none',
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.18s',
              fontSize: 22,
              color: '#b0b0b0',
            }}
            onMouseOver={e => (e.currentTarget.style.background = '#f3f0ff')}
            onMouseOut={e => (e.currentTarget.style.background = 'none')}
          >
            <FaRegClipboard />
          </button>
        </div>
      )}
    </>
  );
};

export default NotificationIcon; 