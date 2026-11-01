import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';

const Dashboard = () => {
  return (
    <DashboardLayout>
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Welcome back, Bryze!</h2>
        <p className="text-gray-600">
          Ito ang magiging laman ng Member Dashboard. Dito natin ilalagay yung Banner Carousel at Self-Check-in widget mamaya.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;