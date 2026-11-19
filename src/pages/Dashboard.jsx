import { useOutletContext } from 'react-router-dom';
import Skeleton from '../components/common/Skeleton';

const Dashboard = () => {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const firstName = currentUser?.name?.trim().split(/\s+/)[0];

  if (isLoadingCurrentUser) {
    return (
      <section
        aria-busy="true"
        className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm"
      >
        <Skeleton className="mb-4 h-8 w-64 max-w-full" />
        <Skeleton className="h-5 w-full max-w-4xl" />
      </section>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">
        Welcome back{firstName ? `, ${firstName}` : ''}!
      </h2>
      <p className="text-gray-600">
        Ito ang magiging laman ng Member Dashboard. Dito natin ilalagay yung Banner Carousel at Self-Check-in widget mamaya.
      </p>
    </div>
  );
};

export default Dashboard;