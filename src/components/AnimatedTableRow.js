import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const AnimatedTableRow = ({ task, index, onStatusChange }) => {
  const rowRef = useRef(null);
  const statusRef = useRef(null);

  useEffect(() => {
    // Stagger animation for table rows
    gsap.fromTo(rowRef.current, 
      { 
        opacity: 0, 
        x: -50 
      },
      { 
        opacity: 1, 
        x: 0, 
        duration: 0.5, 
        delay: index * 0.1,
        ease: "power2.out" 
      }
    );
  }, [index]);

  const handleStatusChange = (newStatus) => {
    // Animate status change
    gsap.to(statusRef.current, {
      scale: 1.1,
      duration: 0.2,
      yoyo: true,
      repeat: 1,
      ease: "power2.out",
      onComplete: () => {
        onStatusChange(task.id, newStatus);
      }
    });
  };

  return (
    <tr ref={rowRef}>
      <td>{task.id}</td>
      <td>{task.title}</td>
      <td>{task.targetEndDate}</td>
      <td>{task.taskType}</td>
      <td>{task.ageing}</td>
      <td>
        <span 
          ref={statusRef}
          className={`status-badge status-${task.status}`}
          onClick={() => handleStatusChange(task.status)}
        >
          {task.status}
        </span>
      </td>
      <td>{task.members}</td>
      <td>
        <button className="action-btn edit-btn">Edit</button>
        <button className="action-btn delete-btn">Delete</button>
      </td>
    </tr>
  );
};

export default AnimatedTableRow; 