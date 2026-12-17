<template>
  <div class="app-root">
    <LoginPanel
      v-if="!authStore.isAuthenticated"
      @authenticated="handleAuthenticated"
    />

    <div v-else class="dashboard-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <div class="topbar-title-group">
            <span class="topbar-badge">SuDu AI</span>
            <h1 class="topbar-title">Production Order Dashboard</h1>
          </div>

          <div class="topbar-user">
            <div class="user-chip">
              <span class="user-name">{{ authStore.user?.name || 'Floor Manager' }}</span>
              <span class="user-email">{{ authStore.user?.email || 'manager@sudu.ai' }}</span>
            </div>
            <button type="button" class="btn-logout" @click="handleLogout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main class="dashboard-main">
        <div class="live-region" role="status" aria-live="polite">
          <div v-if="orderStore.error" class="toast toast-error">
            <span>{{ orderStore.error }}</span>
            <button
              type="button"
              class="toast-close"
              aria-label="Dismiss error notification"
              @click="orderStore.clearMessages()"
            >
              ×
            </button>
          </div>
          <div v-else-if="orderStore.successMessage" class="toast toast-success">
            <span>{{ orderStore.successMessage }}</span>
            <button
              type="button"
              class="toast-close"
              aria-label="Dismiss status notification"
              @click="orderStore.clearMessages()"
            >
              ×
            </button>
          </div>
        </div>

        <section class="kpi-strip" aria-label="Production order summary metrics">
          <article class="kpi-card">
            <span class="kpi-label">Total Orders</span>
            <strong class="kpi-value">{{ orderStore.kpis.total }}</strong>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">Pending</span>
            <strong class="kpi-value kpi-warning">{{ orderStore.kpis.pending }}</strong>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">In Progress</span>
            <strong class="kpi-value kpi-accent">{{ orderStore.kpis.inProgress }}</strong>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">Completed</span>
            <strong class="kpi-value kpi-success">{{ orderStore.kpis.completed }}</strong>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">High / Critical AI Priority</span>
            <strong class="kpi-value kpi-danger">{{ orderStore.kpis.highPriority }}</strong>
          </article>
        </section>

        <OrderForm
          :submitting="orderStore.submitting"
          @create-order="handleCreateOrder"
        />

        <OrderTable
          :orders="orderStore.filteredOrders"
          :loading="orderStore.loading"
          :status-filter="orderStore.statusFilter"
          :sort-by="orderStore.sortBy"
          :updating-ids="orderStore.updatingIds"
          @update:status-filter="orderStore.setStatusFilter"
          @update:sort-by="orderStore.setSortBy"
          @advance-status="handleAdvanceStatus"
        />
      </main>
    </div>
  </div>
</template>

<script setup>
import { onMounted, watch } from 'vue';
import LoginPanel from './components/LoginPanel.vue';
import OrderForm from './components/OrderForm.vue';
import OrderTable from './components/OrderTable.vue';
import { useAuthStore } from './stores/authStore';
import { useOrderStore } from './stores/orderStore';

const authStore = useAuthStore();
const orderStore = useOrderStore();

onMounted(() => {
  if (authStore.isAuthenticated) {
    orderStore.fetchOrders();
  }
});

watch(
  () => authStore.isAuthenticated,
  (loggedIn) => {
    if (loggedIn) {
      orderStore.fetchOrders();
    } else {
      orderStore.resetOrders();
    }
  }
);

function handleAuthenticated() {
  orderStore.clearMessages();
}

function handleLogout() {
  orderStore.resetOrders();
  authStore.logout();
}

async function handleCreateOrder({ payload, onSuccess, onError }) {
  try {
    await orderStore.createOrder(payload, { silentError: true });
    onSuccess();
  } catch (err) {
    onError(err.message || 'Could not create order.');
  }
}

async function handleAdvanceStatus(order) {
  try {
    await orderStore.advanceOrderStatus(order);
  } catch {
    // Error banner is handled reactively via orderStore.error
  }
}
</script>

<style scoped>
.dashboard-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  background: var(--bg-header);
  color: #ffffff;
  border-bottom: 1px solid #1e293b;
}

.topbar-inner {
  max-width: 1220px;
  margin: 0 auto;
  padding: 0.9rem 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.topbar-title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.topbar-badge {
  background: var(--accent);
  color: #ffffff;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
}

.topbar-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
}

.topbar-user {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.user-chip {
  display: flex;
  flex-direction: column;
  text-align: right;
  line-height: 1.25;
}

.user-name {
  font-size: 0.85rem;
  font-weight: 600;
}

.user-email {
  font-size: 0.75rem;
  color: #94a3b8;
}

.btn-logout {
  padding: 0.45rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid #475569;
  background: transparent;
  color: #f8fafc;
  font-size: 0.82rem;
  font-weight: 600;
}

.btn-logout:hover {
  background: #1e293b;
}

.dashboard-main {
  width: 100%;
  max-width: 1220px;
  margin: 0 auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.live-region {
  min-height: 0;
}

.toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
}

.toast-error {
  background: var(--danger-soft);
  border: 1px solid #fecaca;
  color: #991b1b;
}

.toast-success {
  background: var(--success-soft);
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.toast-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 1.2rem;
  line-height: 1;
  padding: 0 0.25rem;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.9rem;
}

.kpi-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 1rem 1.1rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.kpi-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.kpi-value {
  font-size: 1.6rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--text-primary);
}

.kpi-warning {
  color: var(--warning);
}

.kpi-accent {
  color: var(--accent);
}

.kpi-success {
  color: var(--success);
}

.kpi-danger {
  color: var(--danger);
}

@media (max-width: 960px) {
  .kpi-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .dashboard-main {
    padding: 1rem;
  }

  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .user-chip {
    display: none;
  }
}
</style>
