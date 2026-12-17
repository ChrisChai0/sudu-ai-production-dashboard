import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { apiClient } from '../services/api';

const STATUS_TRANSITIONS = {
  Pending: 'In Progress',
  'In Progress': 'Completed',
  Completed: 'Pending',
};

export const useOrderStore = defineStore('orders', () => {
  const orders = ref([]);
  const meta = ref({ total: 0, page: 1, limit: 100 });
  const statusFilter = ref('All');
  const sortBy = ref('priority');
  const page = ref(1);
  const limit = ref(100);
  const loading = ref(false);
  const submitting = ref(false);
  const updatingIds = ref({});
  const error = ref('');
  const successMessage = ref('');

  const kpis = computed(() => {
    const list = orders.value;
    return {
      total: list.length,
      pending: list.filter((o) => o.status === 'Pending').length,
      inProgress: list.filter((o) => o.status === 'In Progress').length,
      completed: list.filter((o) => o.status === 'Completed').length,
      highPriority: list.filter(
        (o) =>
          o.status !== 'Completed' &&
          (o.priorityLevel === 'Critical' || o.priorityLevel === 'High')
      ).length,
    };
  });

  const filteredOrders = computed(() => {
    const base =
      statusFilter.value === 'All'
        ? [...orders.value]
        : orders.value.filter((order) => order.status === statusFilter.value);

    return base.sort((a, b) => {
      if (sortBy.value === 'dueDate') {
        const dateCmp = a.due_date.localeCompare(b.due_date);
        return dateCmp !== 0 ? dateCmp : b.priorityScore - a.priorityScore;
      }
      if (statusFilter.value === 'All') {
        const aCompleted = a.status === 'Completed' ? 1 : 0;
        const bCompleted = b.status === 'Completed' ? 1 : 0;
        if (aCompleted !== bCompleted) {
          return aCompleted - bCompleted;
        }
      }
      const scoreCmp = b.priorityScore - a.priorityScore;
      return scoreCmp !== 0 ? scoreCmp : a.due_date.localeCompare(b.due_date);
    });
  });

  function setStatusFilter(nextFilter) {
    statusFilter.value = nextFilter;
  }

  function setSortBy(nextSort) {
    sortBy.value = nextSort;
  }

  function clearMessages() {
    error.value = '';
    successMessage.value = '';
  }

  function resetOrders() {
    orders.value = [];
    meta.value = { total: 0, page: 1, limit: limit.value };
    updatingIds.value = {};
    clearMessages();
  }

  async function fetchOrders() {
    loading.value = true;
    error.value = '';

    try {
      const response = await apiClient.getOrders({
        page: page.value,
        limit: limit.value,
      });
      orders.value = response.data || [];
      meta.value = response.meta || {
        total: orders.value.length,
        page: page.value,
        limit: limit.value,
      };
    } catch (err) {
      error.value = err.message || 'Failed to load production orders.';
    } finally {
      loading.value = false;
    }
  }

  async function createOrder(payload, { silentError = false } = {}) {
    submitting.value = true;
    error.value = '';
    successMessage.value = '';

    try {
      const response = await apiClient.createOrder(payload);
      const created = response.data;
      orders.value = [created, ...orders.value];
      meta.value = {
        ...meta.value,
        total: meta.value.total + 1,
      };
      successMessage.value = `Order ${created.order_code} (${created.product_name}) created with ${created.priorityLevel} AI priority.`;
      return created;
    } catch (err) {
      if (!silentError) {
        error.value = err.message || 'Failed to create production order.';
      }
      throw err;
    } finally {
      submitting.value = false;
    }
  }

  async function advanceOrderStatus(order) {
    const nextStatus = STATUS_TRANSITIONS[order.status] || 'Pending';
    const previousStatus = order.status;

    updatingIds.value = { ...updatingIds.value, [order.id]: true };
    error.value = '';
    successMessage.value = '';

    // Optimistic status update with rollback on API failure
    const targetIndex = orders.value.findIndex((item) => item.id === order.id);
    if (targetIndex !== -1) {
      orders.value[targetIndex] = { ...orders.value[targetIndex], status: nextStatus };
    }

    try {
      const response = await apiClient.updateOrderStatus(order.id, nextStatus);
      const updated = response.data;
      const idx = orders.value.findIndex((item) => item.id === order.id);
      if (idx !== -1) {
        orders.value[idx] = updated;
      }
      successMessage.value = `Order ${updated.order_code} moved to "${updated.status}".`;
      return updated;
    } catch (err) {
      const rollbackIndex = orders.value.findIndex((item) => item.id === order.id);
      if (rollbackIndex !== -1) {
        orders.value[rollbackIndex] = {
          ...orders.value[rollbackIndex],
          status: previousStatus,
        };
      }
      error.value = err.message || 'Failed to update order status.';
      throw err;
    } finally {
      const copy = { ...updatingIds.value };
      delete copy[order.id];
      updatingIds.value = copy;
    }
  }

  return {
    orders,
    meta,
    statusFilter,
    sortBy,
    page,
    limit,
    loading,
    submitting,
    updatingIds,
    error,
    successMessage,
    kpis,
    filteredOrders,
    setStatusFilter,
    setSortBy,
    clearMessages,
    resetOrders,
    fetchOrders,
    createOrder,
    advanceOrderStatus,
  };
});
