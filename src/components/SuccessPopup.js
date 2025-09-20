import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const SuccessPopup = ({ message, onClose }) => {
  const popupRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const hasAnimatedRef = useRef(false);

  // Keep latest onClose without retriggering main effect
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    // Prevent multiple animations in production
    if (hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    // Animate in
    gsap.fromTo(
      popupRef.current,
      { y: -100, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }
    );
    // Auto-close after 2 seconds with animate out
    const timer = setTimeout(() => {
      gsap.to(popupRef.current, {
        y: -100,
        opacity: 0,
        duration: 0.4,
        ease: 'power2.in',
        onComplete: () => onCloseRef.current && onCloseRef.current(),
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      ref={popupRef}
      style={{
        position: 'fixed',
        top: '40px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: '#27ae60',
        color: 'white',
        padding: '18px 36px',
        borderRadius: '8px',
        fontWeight: 'bold',
        fontSize: '1.1rem',
        zIndex: 9999,
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
      }}
    >
      {message}
    </div>
  );
};

export default SuccessPopup; 