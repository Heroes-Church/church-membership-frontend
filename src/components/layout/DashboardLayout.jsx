import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const DashboardLayout = ({ children }) => {
  const location = useLocation(); // Para malaman natin kung nasaang page tayo

  // Reusable function para ma-highlight yung active menu sa sidebar
  const getNavClass = (path) => {
    return `p-3 rounded-md cursor-pointer transition-colors mb-2 font-medium ${
      location.pathname === path 
        ? "bg-heroes-light text-heroes-green" 
        : "text-gray-600 hover:bg-gray-100"
    }`;
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      
      {/* 1. Sidebar (Left Column) */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo Area */}
        <div className="p-6 border-b border-gray-100 text-center">
          <h2 className="text-2xl font-bold text-heroes-green">heroes</h2>
          <p className="text-[10px] tracking-widest text-gray-400 uppercase">Church</p>
        </div>

        {/* Navigation Menus */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <p className="text-xs font-bold text-gray-400 mb-4 mt-2 px-3">OVERVIEW</p>
          <ul className="mb-6">
            <Link to="/dashboard"><li className={getNavClass('/dashboard')}>🏠 Home</li></Link>
            <Link to="/announcements"><li className={getNavClass('/announcements')}>📢 Announcements</li></Link>
          </ul>

          <p className="text-xs font-bold text-gray-400 mb-4 px-3">COMMUNITY</p>
          <ul>
            <Link to="/events"><li className={getNavClass('/events')}>📅 Events</li></Link>
            <Link to="/lighthouse"><li className={getNavClass('/lighthouse')}>🧭 Lighthouse</li></Link>
            <Link to="/ministry"><li className={getNavClass('/ministry')}>❤️ Ministry</li></Link>
          </ul>
        </nav>
      </aside>

      {/* 2. Main Content Area (Right Column) */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 shadow-sm z-10">
          <h1 className="text-xl font-semibold text-gray-800 capitalize">
            {location.pathname.replace('/', '') || 'Dashboard'}
          </h1>
          
          <div className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-heroes-green">🔔</button>
            {/* Profile Avatar Placeholder */}
            <div className="w-9 h-9 bg-heroes-green text-white rounded-full flex items-center justify-center font-bold shadow-md cursor-pointer">
              BA
            </div>
          </div>
        </header>

        {/* Dynamic Page Content (Dito papasok yung iba't ibang pages) */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-8">
          {children}
        </main>
        
      </div>
    </div>
  );
};

export default DashboardLayout;