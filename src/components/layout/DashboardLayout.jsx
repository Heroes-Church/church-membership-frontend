import { Link, useLocation } from 'react-router-dom';
import ChurchBrand from '../common/ChurchBrand';

const DashboardLayout = ({ children }) => {
  const location = useLocation();

  const getNavClass = (path) =>
    `mb-2 block rounded-md p-3 font-medium transition-colors ${
      location.pathname === path
        ? 'bg-heroes-light text-heroes-green'
        : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <div className="flex h-screen w-full bg-gray-50 font-sans">
      <aside className="flex w-64 flex-col border-r border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-6 text-center">
          <ChurchBrand />
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <p className="mb-4 mt-2 px-3 text-xs font-bold text-gray-400">
            OVERVIEW
          </p>
          <ul className="mb-6">
            <li>
              <Link to="/dashboard" className={getNavClass('/dashboard')}>
                Home
              </Link>
            </li>
            <li>
              <Link to="/announcements" className={getNavClass('/announcements')}>
                Announcements
              </Link>
            </li>
          </ul>

          <p className="mb-4 px-3 text-xs font-bold text-gray-400">
            COMMUNITY
          </p>
          <ul>
            <li>
              <Link to="/events" className={getNavClass('/events')}>
                Events
              </Link>
            </li>
            <li>
              <Link to="/lighthouse" className={getNavClass('/lighthouse')}>
                Lighthouse
              </Link>
            </li>
            <li>
              <Link to="/ministry" className={getNavClass('/ministry')}>
                Ministry
              </Link>
            </li>
            <li>
              <Link to="/settings" className={getNavClass('/settings')}>
                Church Settings
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-8 shadow-sm">
          <h1 className="text-xl font-semibold capitalize text-gray-800">
            {location.pathname.replace('/', '') || 'Dashboard'}
          </h1>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;