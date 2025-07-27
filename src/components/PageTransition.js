import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const PageTransition = ({ children, isVisible }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (isVisible) {
      // Page enter animation
      gsap.fromTo(containerRef.current, 
        { 
          opacity: 0, 
          y: 30 
        },
        { 
          opacity: 1, 
          y: 0, 
          duration: 0.6, 
          ease: "power2.out" 
        }
      );
    } else {
      // Page exit animation
      gsap.to(containerRef.current, {
        opacity: 0,
        y: -30,
        duration: 0.3,
        ease: "power2.in"
      });
    }
  }, [isVisible]);

  return (
    <div ref={containerRef} style={{ opacity: 0 }}>
      {children}
    </div>
  );
};

export default PageTransition; 