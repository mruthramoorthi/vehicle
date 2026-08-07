import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { offerService } from '../../services/api';

const formatPrice = (price) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(price);
};

const statusStyle = (status) => {
  switch (status) {
    case 'accepted': return 'text-green-600';
    case 'rejected': return 'text-red-600';
    case 'countered': return 'text-orange-600';
    default: return 'text-yellow-600';
  }
};

// viewerRole: 'owner' | 'customer' - whose dashboard this list is rendered in.
// Turn-taking is derived from status + last_action_by, not just viewerRole,
// so counter-offers correctly ping-pong between both sides.
const OfferList = ({ offers, viewerRole, onUpdate }) => {
  const [counterOpenId, setCounterOpenId] = useState(null);
  const [counterValue, setCounterValue] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const isMyTurn = (offer) => {
    if (viewerRole === 'owner') {
      return offer.status === 'pending' || (offer.status === 'countered' && offer.last_action_by === 'customer');
    }
    return offer.status === 'countered' && offer.last_action_by === 'owner';
  };

  const activeAmount = (offer) => (offer.status === 'countered' ? offer.counter_amount : offer.offer_amount);

  const handleRespond = async (offer, action, counterAmount) => {
    setError('');
    setBusyId(offer.id);
    try {
      const result = await offerService.respond(offer.id, action, counterAmount);
      if (result.success) {
        setCounterOpenId(null);
        setCounterValue('');
        if (onUpdate) onUpdate();
      }
    } catch (err) {
      setError(err.message || 'Failed to respond to offer');
    } finally {
      setBusyId(null);
    }
  };

  if (!offers || offers.length === 0) {
    return <p className="text-gray-500">No offers found.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}
      {offers.map((offer) => {
        const myTurn = isMyTurn(offer);
        const isTerminal = offer.status === 'accepted' || offer.status === 'rejected';

        return (
          <div key={offer.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <Link to={`/vehicle/${offer.vehicle_id}`} className="font-semibold text-blue-600 hover:underline">
                  {offer.make} {offer.model} ({offer.year})
                </Link>
                {viewerRole === 'owner' && (
                  <p className="text-sm text-gray-600">From: {offer.customer_name}</p>
                )}
                <p className="text-sm text-gray-600">Original offer: {formatPrice(offer.offer_amount)}</p>
                {offer.status === 'countered' && (
                  <p className="text-sm text-gray-600">
                    Latest counter ({offer.last_action_by === 'owner' ? 'from owner' : 'from you'}): {formatPrice(offer.counter_amount)}
                  </p>
                )}
                <p className="text-sm text-gray-600">
                  Status: <span className={`font-medium ${statusStyle(offer.status)}`}>
                    {offer.status.toUpperCase()}
                  </span>
                  {isTerminal && ' (closed)'}
                  {!isTerminal && !myTurn && ' - waiting on the other side'}
                </p>
              </div>

              {myTurn && (
                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-2">
                    <button
                      disabled={busyId === offer.id}
                      onClick={() => handleRespond(offer, 'accept')}
                      className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 disabled:opacity-50"
                    >
                      Accept {formatPrice(activeAmount(offer))}
                    </button>
                    <button
                      disabled={busyId === offer.id}
                      onClick={() => handleRespond(offer, 'reject')}
                      className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      disabled={busyId === offer.id}
                      onClick={() => setCounterOpenId(counterOpenId === offer.id ? null : offer.id)}
                      className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 disabled:opacity-50"
                    >
                      Counter
                    </button>
                  </div>

                  {counterOpenId === offer.id && (
                    <div className="flex gap-2 items-center">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Your price"
                        value={counterValue}
                        onChange={(e) => setCounterValue(e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-sm w-32"
                      />
                      <button
                        disabled={busyId === offer.id || !counterValue}
                        onClick={() => handleRespond(offer, 'counter', Number(counterValue))}
                        className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default OfferList;
