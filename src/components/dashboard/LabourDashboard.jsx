import React from 'react';

const LabourDashboard = ({ user, onLogout }) => {
  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-800">VehicleConnect</h1>
              <span className="ml-2 text-sm text-gray-500">(Labour)</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="hidden sm:inline text-sm text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={onLogout}
                className="px-3 py-1 text-sm text-white bg-red-600 rounded hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Labour Dashboard</h2>
          <p className="text-gray-600">
            Labour/Support staff dashboard. This area is for vehicle inspection
            and logistics management tasks.
          </p>
          <div className="mt-4 p-4 bg-gray-50 rounded">
            <p className="text-sm text-gray-500">Labour features coming soon...</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabourDashboard;