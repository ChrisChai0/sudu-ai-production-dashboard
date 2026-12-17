import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { apiClient, setUnauthorizedHandler } from '../services/api';

const TOKEN_STORAGE_KEY = 'sudu_jwt_token';
const USER_STORAGE_KEY = 'sudu_user_profile';

export const DEMO_CREDENTIALS = Object.freeze({
  email: 'manager@sudu.ai',
  password: 'SuDuDemo2026!',
});

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const user = ref(readStoredUser());
  const loading = ref(false);
  const error = ref('');

  const isAuthenticated = computed(() => Boolean(token.value));

  function persistSession(newToken, newUser) {
    token.value = newToken;
    user.value = newUser;
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
  }

  function logout() {
    token.value = '';
    user.value = null;
    error.value = '';
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  }

  setUnauthorizedHandler(() => {
    logout();
  });

  async function login(email, password) {
    loading.value = true;
    error.value = '';

    try {
      const response = await apiClient.login(email, password);
      persistSession(response.token, response.user);
      return response.user;
    } catch (err) {
      error.value = err.message || 'Authentication failed';
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function loginAsDemo() {
    return login(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
  }

  return {
    token,
    user,
    loading,
    error,
    isAuthenticated,
    login,
    loginAsDemo,
    logout,
  };
});
