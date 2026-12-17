<template>
  <section class="login-wrapper" aria-labelledby="login-heading">
    <div class="login-card">
      <div class="login-brand">
        <span class="brand-pill">SuDu AI · MES &amp; ERP</span>
        <h1 id="login-heading" class="login-title">Production Order Dashboard</h1>
        <p class="login-subtitle">
          Sign in to schedule manufacturing runs, monitor floor status, and inspect AI priority
          rankings.
        </p>
      </div>

      <div
        v-if="authStore.error"
        class="alert alert-error"
        role="alert"
        aria-live="polite"
      >
        {{ authStore.error }}
      </div>

      <form class="login-form" @submit.prevent="handleSubmit">
        <div class="field-group">
          <label for="login-email">Manager Email</label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            autocomplete="username"
            required
            placeholder="manager@sudu.ai"
          />
        </div>

        <div class="field-group">
          <label for="login-password">Password</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            placeholder="Enter password"
          />
        </div>

        <button
          type="submit"
          class="btn-primary"
          :disabled="authStore.loading"
        >
          {{ authStore.loading ? 'Signing in...' : 'Sign In with Credentials' }}
        </button>
      </form>

      <div class="divider" role="separator">
        <span>or instant evaluator access</span>
      </div>

      <button
        type="button"
        class="btn-demo"
        :disabled="authStore.loading"
        @click="handleDemoLogin"
      >
        One-Click Demo Manager Login
      </button>

      <p class="demo-hint">
        Pre-filled demo account: <code>{{ DEMO_CREDENTIALS.email }}</code> /
        <code>{{ DEMO_CREDENTIALS.password }}</code>
      </p>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { DEMO_CREDENTIALS, useAuthStore } from '../stores/authStore';

const emit = defineEmits(['authenticated']);
const authStore = useAuthStore();

const email = ref(DEMO_CREDENTIALS.email);
const password = ref(DEMO_CREDENTIALS.password);

async function handleSubmit() {
  try {
    await authStore.login(email.value, password.value);
    emit('authenticated');
  } catch {
    // Error message is surfaced via authStore.error
  }
}

async function handleDemoLogin() {
  email.value = DEMO_CREDENTIALS.email;
  password.value = DEMO_CREDENTIALS.password;
  try {
    await authStore.loginAsDemo();
    emit('authenticated');
  } catch {
    // Error message is surfaced via authStore.error
  }
}
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #1e3a8a 100%);
}

.login-card {
  width: 100%;
  max-width: 440px;
  background: var(--bg-surface);
  border-radius: var(--radius-lg);
  padding: 2rem;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.35);
}

.login-brand {
  margin-bottom: 1.5rem;
}

.brand-pill {
  display: inline-block;
  padding: 0.25rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.login-title {
  margin: 0.75rem 0 0.35rem;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.login-subtitle {
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-secondary);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-group label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
}

.field-group input {
  width: 100%;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  color: var(--text-primary);
  background: #ffffff;
}

.field-group input:focus {
  border-color: var(--accent);
}

.btn-primary {
  margin-top: 0.25rem;
  padding: 0.72rem 1rem;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #ffffff;
  font-size: 0.95rem;
  font-weight: 600;
  transition: background-color 0.15s ease;
}

.btn-primary:hover:not(:disabled) {
  background: var(--accent-hover);
}

.divider {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1.25rem 0;
  color: var(--text-muted);
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border-color);
}

.btn-demo {
  width: 100%;
  padding: 0.78rem 1rem;
  border: 2px solid #0f172a;
  border-radius: var(--radius-sm);
  background: #0f172a;
  color: #ffffff;
  font-size: 0.95rem;
  font-weight: 700;
  transition: background-color 0.15s ease, transform 0.1s ease;
}

.btn-demo:hover:not(:disabled) {
  background: #1e293b;
}

.demo-hint {
  margin: 0.85rem 0 0;
  font-size: 0.8rem;
  color: var(--text-muted);
  text-align: center;
}

.demo-hint code {
  background: var(--bg-subtle);
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  color: var(--text-primary);
}

.alert-error {
  margin-bottom: 1rem;
  padding: 0.7rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 0.88rem;
  font-weight: 500;
}
</style>
