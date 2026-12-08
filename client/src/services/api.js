const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const fetchApi = async (endpoint, options = {}) => {
  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  // Attach token from localStorage if present as backup for cross-origin or local dev setups
  const savedToken = localStorage.getItem('token');
  if (savedToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${savedToken}`;
  }

  const config = {
    ...options,
    headers,
    credentials: 'include', // sends HTTP-only cookies
  };

  try {
    const response = await fetch(url, config);

    // If 204 No Content
    if (response.status === 204) {
      return { success: true };
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.errors = data.errors || null;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      error.message = 'Unable to connect to the backend server. Please verify the server is running on port 5000.';
    }
    throw error;
  }
};

/* ========================================================
   Authentication API
   ======================================================== */
export const authApi = {
  login: (credentials) =>
    fetchApi('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (userData) =>
    fetchApi('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  logout: () =>
    fetchApi('/auth/logout', {
      method: 'POST',
    }),

  getMe: () =>
    fetchApi('/auth/me', {
      method: 'GET',
    }),

  updateProfile: (profileData) =>
    fetchApi('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(profileData),
    }),
};

/* ========================================================
   Events API
   ======================================================== */
export const eventsApi = {
  getEvents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const queryString = query.toString();
    return fetchApi(`/events${queryString ? `?${queryString}` : ''}`);
  },

  getEventById: (id) =>
    fetchApi(`/events/${id}`),

  createEvent: (eventData) =>
    fetchApi('/events', {
      method: 'POST',
      body: JSON.stringify(eventData),
    }),

  updateEvent: (id, eventData) =>
    fetchApi(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(eventData),
    }),

  updateStatus: (id, status) =>
    fetchApi(`/events/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteEvent: (id) =>
    fetchApi(`/events/${id}`, {
      method: 'DELETE',
    }),

  registerForEvent: (id) =>
    fetchApi(`/events/${id}/register`, {
      method: 'POST',
    }),

  uploadImage: ({ imageData, fileName }) =>
    fetchApi('/events/upload-image', {
      method: 'POST',
      body: JSON.stringify({ imageData, fileName }),
    }),
};

/* ========================================================
   Registrations API
   ======================================================== */
export const registrationsApi = {
  getMyRegistrations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchApi(`/registrations/my${query ? `?${query}` : ''}`);
  },

  cancelRegistration: (id) =>
    fetchApi(`/registrations/${id}`, {
      method: 'DELETE',
    }),

  getEventRegistrations: (eventId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchApi(`/admin/events/${eventId}/registrations${query ? `?${query}` : ''}`);
  },

  getAllRegistrations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchApi(`/admin/registrations${query ? `?${query}` : ''}`);
  },

  updateRegistrationStatus: (id, status) =>
    fetchApi(`/admin/registrations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getCertificate: (registrationId) =>
    fetchApi(`/registrations/${registrationId}/certificate`),

  downloadCertificatePdf: async (registrationId, fallbackName = 'certificate.pdf') => {
    const url = `${BASE_URL}/registrations/${registrationId}/certificate/pdf`;
    const headers = {};
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      headers.Authorization = `Bearer ${savedToken}`;
    }
    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to download certificate PDF.');
    }
    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fallbackName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  },
};

/* ========================================================
   Admin Analytics API
   ======================================================== */
export const analyticsApi = {
  getOverview: () =>
    fetchApi('/admin/analytics/overview'),

  getTrends: () =>
    fetchApi('/admin/analytics/registrations'),

  getCategories: () =>
    fetchApi('/admin/analytics/categories'),
};

/* ========================================================
   AI Description Generator API
   ======================================================== */
export const aiApi = {
  generateDescription: (payload) =>
    fetchApi('/ai/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
