const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

const TOKEN_STORAGE_KEY = 'sudu_jwt_token';

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    throw new ApiError(
      'Unable to reach the production server. Please verify the API is running.',
      0
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler && !endpoint.startsWith('/auth/login')) {
      unauthorizedHandler();
    }

    const message =
      (Array.isArray(payload?.details) && payload.details.length > 0
        ? payload.details.join(' ')
        : payload?.message || payload?.error) ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, payload?.details || []);
  }

  return payload;
}

export const apiClient = {
  login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getOrders({ status, page = 1, limit = 100 } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'All') {
      params.set('status', status);
    }
    params.set('page', String(page));
    params.set('limit', String(limit));
    return request(`/orders?${params.toString()}`, { method: 'GET' });
  },

  createOrder(orderPayload) {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload),
    });
  },

  updateOrderStatus(id, status) {
    const body = status ? JSON.stringify({ status }) : JSON.stringify({});
    return request(`/orders/${id}`, {
      method: 'PATCH',
      body,
    });
  },
};
