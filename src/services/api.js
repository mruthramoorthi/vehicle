import { getDeviceId, getDeviceInfo } from '../utils/device';

const API_URL = '/api';

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.message || 'Something went wrong');
    err.code = data.code;
    err.data = data.data;
    throw err;
  }
  return data;
};

// Token management
const setToken = (token) => {
  localStorage.setItem('authToken', token);
};

const getToken = () => {
  return localStorage.getItem('authToken');
};

const removeToken = () => {
  localStorage.removeItem('authToken');
};

const getHeaders = (multipart = false) => {
  const headers = {};
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!multipart) {
    headers['Content-Type'] = 'application/json';
  }
  headers['X-Device-Info'] = getDeviceInfo();
  return headers;
};

// Auth Service
export const authService = {
  register: async (data) => {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  verifyOTP: async (email, otp) => {
    const response = await fetch(`${API_URL}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    return handleResponse(response);
  },

  resendOTP: async (email) => {
    const response = await fetch(`${API_URL}/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return handleResponse(response);
  },

  login: async (username, password) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await handleResponse(response);
    if (data.data?.token) {
      setToken(data.data.token);
    }
    return data;
  },

  checkUsername: async (username) => {
    const response = await fetch(`${API_URL}/auth/check-username/${encodeURIComponent(username)}`);
    return handleResponse(response);
  },

  getProfile: async () => {
    const response = await fetch(`${API_URL}/auth/profile`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// Vehicle Service
export const vehicleService = {
  list: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_URL}/vehicles?${params}`);
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/vehicles/${id}?deviceId=${encodeURIComponent(getDeviceId())}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (formData) => {
    const response = await fetch(`${API_URL}/vehicles`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData
    });
    return handleResponse(response);
  },

  update: async (id, formData) => {
    const response = await fetch(`${API_URL}/vehicles/${id}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: formData
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_URL}/vehicles/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getViewers: async (id) => {
    const response = await fetch(`${API_URL}/vehicles/${id}/viewers`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  updateStatus: async (id, statusData) => {
    const response = await fetch(`${API_URL}/vehicles/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(statusData)
    });
    return handleResponse(response);
  },

  getMyListings: async () => {
    const response = await fetch(`${API_URL}/vehicles/my/listings`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getPendingListings: async () => {
    const response = await fetch(`${API_URL}/vehicles/pending/listings`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  approveListing: async (id, approve) => {
    const response = await fetch(`${API_URL}/vehicles/${id}/approve`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ approve })
    });
    return handleResponse(response);
  }
};

// Offer Service
export const offerService = {
  create: async (data) => {
    const response = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  getMyOffers: async () => {
    const response = await fetch(`${API_URL}/offers/my`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getPendingOffers: async () => {
    const response = await fetch(`${API_URL}/offers/pending`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getAllOffers: async () => {
    const response = await fetch(`${API_URL}/offers/all`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  respond: async (id, action, counterAmount) => {
    const response = await fetch(`${API_URL}/offers/${id}/respond`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ action, counter_amount: counterAmount })
    });
    return handleResponse(response);
  }
};

// Interest Service
export const interestService = {
  create: async (data) => {
    const response = await fetch(`${API_URL}/interests`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  deleteComment: async (id) => {
    const response = await fetch(`${API_URL}/interests/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getForVehicle: async (vehicleId) => {
    const response = await fetch(`${API_URL}/interests/vehicle/${vehicleId}`);
    return handleResponse(response);
  }
};

// Chat Service
export const chatService = {
  send: async (data) => {
    const response = await fetch(`${API_URL}/chats`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  getConversations: async () => {
    const response = await fetch(`${API_URL}/chats/conversations`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getThread: async (vehicleId, otherUserId) => {
    const response = await fetch(`${API_URL}/chats/${vehicleId}/${otherUserId}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  markAsRead: async (threadId) => {
    const response = await fetch(`${API_URL}/chats/${threadId}/read`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// Analytics Service
export const analyticsService = {
  getSales: async (range, from, to) => {
    const params = new URLSearchParams({ range });
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    const response = await fetch(`${API_URL}/analytics/sales?${params}`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  getUsers: async () => {
    const response = await fetch(`${API_URL}/analytics/users`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// Category Service
export const categoryService = {
  list: async (type) => {
    const qs = type ? `?type=${type}` : '';
    const response = await fetch(`${API_URL}/categories${qs}`);
    return handleResponse(response);
  },

  listAll: async () => {
    const response = await fetch(`${API_URL}/categories/all`, {
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  create: async (data) => {
    const response = await fetch(`${API_URL}/categories`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id, data) => {
    const response = await fetch(`${API_URL}/categories/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_URL}/categories/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// Dealer Service
export const dealerService = {
  list: async () => {
    const response = await fetch(`${API_URL}/dealers`, { headers: getHeaders() });
    return handleResponse(response);
  },
  create: async (data) => {
    const response = await fetch(`${API_URL}/dealers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  update: async (id, data) => {
    const response = await fetch(`${API_URL}/dealers/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  delete: async (id) => {
    const response = await fetch(`${API_URL}/dealers/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

// Outward Service (mark vehicles sold, view/edit/cancel records, print receipt)
export const outwardService = {
  getStock: async ({ q, category } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const response = await fetch(`${API_URL}/outward/stock${qs}`, { headers: getHeaders() });
    return handleResponse(response);
  },
  getHistory: async () => {
    const response = await fetch(`${API_URL}/outward/history`, { headers: getHeaders() });
    return handleResponse(response);
  },
  getById: async (id) => {
    const response = await fetch(`${API_URL}/outward/${id}`, { headers: getHeaders() });
    return handleResponse(response);
  },
  create: async (data) => {
    const response = await fetch(`${API_URL}/outward`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  update: async (id, data) => {
    const response = await fetch(`${API_URL}/outward/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  cancel: async (id) => {
    const response = await fetch(`${API_URL}/outward/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  },
  getReceipt: async (id) => {
    const response = await fetch(`${API_URL}/outward/${id}/receipt`, { headers: getHeaders() });
    return handleResponse(response);
  }
};

// Vehicle Details Master (categories) + Vehicle Features Master (options)
export const vehicleDetailService = {
  listTypes: async () => {
    const response = await fetch(`${API_URL}/vehicle-details/types`);
    return handleResponse(response);
  },
  listAllTypes: async () => {
    const response = await fetch(`${API_URL}/vehicle-details/types/all`, { headers: getHeaders() });
    return handleResponse(response);
  },
  createType: async (data) => {
    const response = await fetch(`${API_URL}/vehicle-details/types`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  updateType: async (id, data) => {
    const response = await fetch(`${API_URL}/vehicle-details/types/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  deleteType: async (id) => {
    const response = await fetch(`${API_URL}/vehicle-details/types/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  },

  listOptions: async (detailTypeId) => {
    const qs = detailTypeId ? `?detailTypeId=${detailTypeId}` : '';
    const response = await fetch(`${API_URL}/vehicle-details/options${qs}`);
    return handleResponse(response);
  },
  listAllOptions: async () => {
    const response = await fetch(`${API_URL}/vehicle-details/options/all`, { headers: getHeaders() });
    return handleResponse(response);
  },
  createOption: async (data) => {
    const response = await fetch(`${API_URL}/vehicle-details/options`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  updateOption: async (id, data) => {
    const response = await fetch(`${API_URL}/vehicle-details/options/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },
  deleteOption: async (id) => {
    const response = await fetch(`${API_URL}/vehicle-details/options/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(response);
  }
};

export { setToken, getToken, removeToken };