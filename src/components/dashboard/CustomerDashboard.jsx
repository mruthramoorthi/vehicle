import React, { useState, useEffect } from 'react';
import VehicleList from '../vehicles/VehicleList';
import VehicleFilters from '../vehicles/VehicleFilters';
import OfferList from '../offers/OfferList';
import { vehicleService, offerService } from '../../services/api';

const CustomerDashboard = ({ user, onLogout }) => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({});
  const [activeTab, setActiveTab] = useState('browse');
  const [myOffers, setMyOffers] = useState([]);

  useEffect(() => {
    loadVehicles();
  }, [filters]);

  useEffect(() => {
    if (activeTab === 'offers') {
      loadMyOffers();
    }
  }, [activeTab]);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const result = await vehicleService.list(filters);
      if (result.success) {
        setVehicles(result.data);
      }
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyOffers = async () => {
    try {
      const result = await offerService.getMyOffers();
      if (result.success) setMyOffers(result.data);
    } catch (error) {
      console.error('Failed to load offers:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-y-2 py-3 sm:h-16 sm:py-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-800">VehicleConnect</h1>
              <span className="text-sm text-blue-600 font-medium">(Customer)</span>
            </div>
            <div className="flex items-center space-x-3 order-3 sm:order-2 w-full sm:w-auto justify-end sm:justify-start">
              <span className="hidden sm:inline text-sm text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={onLogout}
                className="px-3 py-1 text-sm text-white bg-red-600 rounded hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
          <div className="flex space-x-2 overflow-x-auto pb-2 sm:pb-3 -mx-1 px-1">
            <button
              onClick={() => setActiveTab('browse')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'browse' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Browse
            </button>
            <button
              onClick={() => setActiveTab('offers')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'offers' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              My Offers
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'browse' && (
          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-64 flex-shrink-0">
              <VehicleFilters filters={filters} setFilters={setFilters} />
            </div>
            <div className="flex-1">
              <VehicleList vehicles={vehicles} loading={loading} />
            </div>
          </div>
        )}

        {activeTab === 'offers' && (
          <div>
            <h2 className="text-lg font-semibold mb-4">My Offers</h2>
            <OfferList offers={myOffers} viewerRole="customer" onUpdate={loadMyOffers} />
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;
