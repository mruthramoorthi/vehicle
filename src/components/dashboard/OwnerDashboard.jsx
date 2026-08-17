import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import VehicleList from '../vehicles/VehicleList';
import OfferList from '../offers/OfferList';
import SalesChart from '../analytics/SalesChart';
import UserTracker from '../analytics/UserTracker';
import ChatPanel from '../chat/ChatPanel';
import CategoryManager from '../categories/CategoryManager';
import DealerManager from '../dealers/DealerManager';
import OutwardPage from '../outward/OutwardPage';
import DetailTypeManager from '../vehicleDetails/DetailTypeManager';
import FeatureOptionManager from '../vehicleDetails/FeatureOptionManager';
import { vehicleService, offerService } from '../../services/api';

const OwnerDashboard = ({ user, onLogout }) => {
  const [myListings, setMyListings] = useState([]);
  const [listingFilter, setListingFilter] = useState('all');
  const filteredListings = myListings.filter((v) => {
    if (listingFilter === 'available') return v.status === 'available';
    if (listingFilter === 'sold') return v.status === 'sold' || v.status === 'scrap';
    return true;
  });
  const [pendingListings, setPendingListings] = useState([]);
  const [pendingOffers, setPendingOffers] = useState([]);
  const [allOffers, setAllOffers] = useState([]);
  const [showAllOffers, setShowAllOffers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('listings');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [listings, pending, offers] = await Promise.all([
        vehicleService.getMyListings(),
        vehicleService.getPendingListings(),
        offerService.getPendingOffers()
      ]);
      if (listings.success) setMyListings(listings.data);
      if (pending.success) setPendingListings(pending.data);
      if (offers.success) setPendingOffers(offers.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAllOffers = async () => {
    try {
      const result = await offerService.getAllOffers();
      if (result.success) setAllOffers(result.data);
    } catch (error) {
      console.error('Failed to load all offers:', error);
    }
  };

  const toggleAllOffers = async () => {
    const next = !showAllOffers;
    setShowAllOffers(next);
    if (next) await loadAllOffers();
    else loadData();
  };

  const handleApproveListing = async (id, approve) => {
    try {
      const result = await vehicleService.approveListing(id, approve);
      if (result.success) {
        loadData();
      }
    } catch (error) {
      console.error('Failed to approve listing:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-y-2 py-3 sm:h-16 sm:py-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-800">VehicleConnect</h1>
              <span className="text-sm text-blue-600 font-medium">(Owner)</span>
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
          <div className="flex space-x-2 overflow-x-auto pb-2 sm:pb-3 -mx-1 px-1 scrollbar-thin">
            <button
              onClick={() => setActiveTab('listings')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'listings' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              My Listings
            </button>
            <button
              onClick={() => setActiveTab('pending')}
              className={`shrink-0 relative px-3 py-1 text-sm rounded ${
                activeTab === 'pending' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Pending Reviews
              {pendingListings.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {pendingListings.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('offers')}
              className={`shrink-0 relative px-3 py-1 text-sm rounded ${
                activeTab === 'offers' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Offers
              {pendingOffers.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {pendingOffers.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'chat' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'analytics' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'categories' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Categories
            </button>
            <button
              onClick={() => setActiveTab('outward')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'outward' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Stock / Outward
            </button>
            <button
              onClick={() => setActiveTab('dealers')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'dealers' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dealers
            </button>
            <button
              onClick={() => setActiveTab('detailTypes')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'detailTypes' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Vehicle Details Master
            </button>
            <button
              onClick={() => setActiveTab('featureOptions')}
              className={`shrink-0 px-3 py-1 text-sm rounded ${
                activeTab === 'featureOptions' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Vehicle Features Master
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'listings' && (
          <div>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <h2 className="text-lg font-semibold">My Listings</h2>
              <Link
                to="/add-vehicle"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Add New Vehicle
              </Link>
            </div>
            <div className="flex gap-2 mb-4">
              {['all', 'available', 'sold'].map((f) => (
                <button
                  key={f}
                  onClick={() => setListingFilter(f)}
                  className={`px-3 py-1 text-sm rounded capitalize ${
                    listingFilter === f
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <VehicleList vehicles={filteredListings} loading={loading} isOwner onDeleted={loadData} />
          </div>
        )}

        {activeTab === 'pending' && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Pending Reviews</h2>
            {pendingListings.length === 0 ? (
              <p className="text-gray-500">No pending listings to review.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingListings.map((listing) => (
                  <div key={listing.id} className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{listing.make} {listing.model}</h3>
                      <span className="text-sm text-gray-500">#{listing.id}</span>
                    </div>
                    <p className="text-sm text-gray-600">Year: {listing.year}</p>
                    <p className="text-sm text-gray-600">Price: ₹{listing.price}</p>
                    <p className="text-sm text-gray-600">Seller: {listing.seller_name}</p>
                    <div className="mt-3 flex space-x-2">
                      <button
                        onClick={() => handleApproveListing(listing.id, true)}
                        className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleApproveListing(listing.id, false)}
                        className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'offers' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">
                {showAllOffers ? 'All Offers' : 'Offers Needing Your Response'}
              </h2>
              <button
                onClick={toggleAllOffers}
                className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
              >
                {showAllOffers ? 'Back to Pending' : 'View All Offers'}
              </button>
            </div>
            <OfferList
              offers={showAllOffers ? allOffers : pendingOffers}
              viewerRole="owner"
              onUpdate={showAllOffers ? loadAllOffers : loadData}
            />
          </div>
        )}

        {activeTab === 'chat' && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Chats</h2>
            <ChatPanel user={user} role="owner" />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold mb-4">Analytics</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SalesChart />
              <UserTracker />
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <CategoryManager />
        )}

        {activeTab === 'outward' && (
          <OutwardPage />
        )}

        {activeTab === 'dealers' && (
          <DealerManager />
        )}

        {activeTab === 'detailTypes' && (
          <DetailTypeManager />
        )}

        {activeTab === 'featureOptions' && (
          <FeatureOptionManager />
        )}
      </div>
    </div>
  );
};

export default OwnerDashboard;