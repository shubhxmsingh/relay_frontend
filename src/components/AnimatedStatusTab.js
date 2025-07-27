import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const AnimatedStatusTab = ({ label, count, className, isActive, onClick }) => {
  const tabRef = useRef(null);
  const countRef = useRef(null);

  useEffect(() => {
    // Initial animation when component mounts
    gsap.fromTo(tabRef.current, 
      { 
        opacity: 0, 
        y: 20, 
        scale: 0.8 
      },
      { 
        opacity: 1, 
        y: 0, 
        scale: 1, 
        duration: 0.6, 
        ease: "back.out(1.7)" 
      }
    );
  }, []);

  useEffect(() => {
    // Animate count changes
    if (countRef.current) {
      gsap.to(countRef.current, {
        scale: 1.2,
        duration: 0.2,
        yoyo: true,
        repeat: 1,
        ease: "power2.out"
      });
    }
  }, [count]);

  const handleClick = () => {
    // Click animation
    gsap.to(tabRef.current, {
      scale: 0.95,
      duration: 0.1,
      yoyo: true,
      repeat: 1,
      ease: "power2.out",
      onComplete: onClick
    });
  };

  return (
    <button 
      ref={tabRef}
      className={`task-status-tab ${className} ${isActive ? 'active' : ''}`}
      onClick={handleClick}
    >
      <b>{label}</b> 
      <span ref={countRef}>{count}</span>
    </button>
  );
};

export default AnimatedStatusTab; 