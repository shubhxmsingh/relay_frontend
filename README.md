# TaskBoard Application

A modern, responsive task management dashboard built with React.

## Features

- **Fixed Sidebar**: The sidebar is now fixed and doesn't scroll with the content
- **Responsive Design**: Fully responsive across all screen sizes
- **Mobile-First**: Optimized for mobile devices with slide-out navigation
- **Modern UI**: Clean, professional interface with smooth animations
- **Component-Based Architecture**: Well-structured, maintainable code

## Project Structure

```
taskboard/
├── public/
│   ├── favicon.ico
│   ├── index.html
│   ├── logo192.png
│   ├── logo512.png
│   ├── manifest.json
│   └── robots.txt
├── src/
│   ├── App.js
│   ├── App.css
│   ├── App.test.js
│   ├── index.js
│   ├── index.css
│   ├── Login.js
│   ├── Login.css
│   ├── reportWebVitals.js
│   ├── serviceWorkerRegistration.js
│   ├── service-worker.js
│   ├── setupTests.js
│   ├── assets/
│   │   ├── illustration.png
│   │   ├── logo.svg
│   │   └── vmart-logo.png
│   ├── components/
│   │   ├── AddGroupModal.js
│   │   ├── AddTaskModal.js
│   │   ├── AddTaskModal.css
│   │   ├── AnimatedStatusTab.js
│   │   ├── AnimatedTableRow.js
│   │   ├── MobileMenuToggle.js
│   │   ├── MobileMenuToggle.css
│   │   ├── NotificationIcon.js
│   │   ├── PageTransition.js
│   │   ├── Sidebar.js
│   │   ├── Sidebar.css
│   │   ├── TaskBoard.js
│   │   ├── TaskBoard.css
│   │   └── TransferTaskModal.js
│   ├── layouts/
│   │   ├── DashboardLayout.js
│   │   └── DashboardLayout.css
│   ├── pages/
│   │   ├── Dashboard.js
│   │   ├── Groups.js
│   │   ├── MyTask.js
│   │   ├── Project.js
│   │   ├── Summarize.js
│   │   ├── Task.js
│   │   └── Task.css
│   ├── hooks/
│   └── utils/
├── package.json
├── package-lock.json
└── README.md
```

## Key Improvements

### 1. Fixed Sidebar
- Sidebar is now `position: fixed` and doesn't scroll with content
- Full viewport height (`100vh` and `100dvh` for mobile)
- Smooth collapse/expand animations

### 2. Responsive Design
- **Desktop**: Full sidebar with text labels
- **Tablet**: Collapsible sidebar
- **Mobile**: Slide-out navigation with overlay

### 3. Mobile Optimization
- Touch-friendly interface
- Mobile menu toggle button
- Overlay background when sidebar is open
- Auto-close sidebar when clicking links

### 4. Better Structure
- Separated concerns into components, layouts, and pages
- Modular CSS files for each component
- Clean, maintainable code structure

## Usage

1. **Desktop**: Use the hamburger menu to collapse/expand the sidebar
2. **Mobile**: Tap the menu button to open/close the sidebar
3. **Navigation**: Click on sidebar links to navigate (mobile auto-closes sidebar)

## Technologies Used

- React 18
- CSS3 with Flexbox and Grid
- React Icons
- Responsive design principles

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm start
   ```

3. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile) 