<template>
  <section class="panel" aria-labelledby="orders-table-heading">
    <div class="table-toolbar">
      <div>
        <h2 id="orders-table-heading" class="panel-title">Production Orders Queue</h2>
        <p class="panel-subtitle">
          Showing {{ orders.length }} {{ orders.length === 1 ? 'order' : 'orders' }}
        </p>
      </div>

      <div class="toolbar-controls">
        <div class="filter-tabs" role="group" aria-label="Filter orders by status">
          <button
            v-for="tab in STATUS_TABS"
            :key="tab"
            type="button"
            class="filter-tab"
            :class="{ active: statusFilter === tab }"
            :aria-pressed="statusFilter === tab"
            @click="$emit('update:statusFilter', tab)"
          >
            {{ tab }}
          </button>
        </div>

        <div class="sort-control">
          <label for="order-sort-select" class="sort-label">Sort by</label>
          <select
            id="order-sort-select"
            :value="sortBy"
            class="sort-select"
            @change="$emit('update:sortBy', $event.target.value)"
          >
            <option value="priority">AI Priority Score</option>
            <option value="dueDate">Due Date (Earliest)</option>
          </select>
        </div>
      </div>
    </div>

    <div v-if="loading" class="state-box" role="status" aria-live="polite">
      Loading production orders...
    </div>

    <div v-else-if="orders.length === 0" class="state-box">
      No production orders match the selected filter.
    </div>

    <div v-else class="table-scroll">
      <table class="orders-table">
        <caption class="sr-only">
          Production orders with AI priority scoring, current status, and due dates
        </caption>
        <thead>
          <tr>
            <th scope="col">Order ID</th>
            <th scope="col">Product Name</th>
            <th scope="col" class="num-col">Quantity</th>
            <th scope="col">AI Priority</th>
            <th scope="col">Status</th>
            <th scope="col">Due Date</th>
            <th scope="col" class="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders" :key="order.id">
            <td data-label="Order ID" class="order-code">
              {{ order.order_code }}
            </td>
            <td data-label="Product Name" class="product-name">
              {{ order.product_name }}
            </td>
            <td data-label="Quantity" class="num-col tabular">
              {{ Number(order.quantity).toLocaleString() }}
            </td>
            <td data-label="AI Priority">
              <PriorityBadge
                :score="order.priorityScore"
                :level="order.priorityLevel"
                :reason="order.priorityReason"
              />
            </td>
            <td data-label="Status">
              <span class="status-badge" :class="statusClass(order.status)">
                {{ order.status }}
              </span>
            </td>
            <td data-label="Due Date" class="tabular">
              {{ order.due_date }}
            </td>
            <td data-label="Actions" class="actions-col">
              <button
                type="button"
                class="btn-action"
                :class="actionButtonClass(order.status)"
                :disabled="Boolean(updatingIds[order.id])"
                :aria-label="`Advance status for order ${order.order_code}`"
                @click="$emit('advance-status', order)"
              >
                {{
                  updatingIds[order.id]
                    ? 'Updating...'
                    : actionButtonLabel(order.status)
                }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import PriorityBadge from './PriorityBadge.vue';

const STATUS_TABS = ['All', 'Pending', 'In Progress', 'Completed'];

defineProps({
  orders: {
    type: Array,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  statusFilter: {
    type: String,
    default: 'All',
  },
  sortBy: {
    type: String,
    default: 'priority',
  },
  updatingIds: {
    type: Object,
    default: () => ({}),
  },
});

defineEmits(['update:statusFilter', 'update:sortBy', 'advance-status']);

function statusClass(status) {
  if (status === 'Completed') return 'status-completed';
  if (status === 'In Progress') return 'status-progress';
  return 'status-pending';
}

function actionButtonLabel(status) {
  if (status === 'Pending') return 'Start Production';
  if (status === 'In Progress') return 'Mark Completed';
  return 'Reopen';
}

function actionButtonClass(status) {
  if (status === 'Pending') return 'btn-start';
  if (status === 'In Progress') return 'btn-complete';
  return 'btn-reopen';
}
</script>

<style scoped>
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 1.25rem 1.5rem;
  box-shadow: var(--shadow-sm);
}

.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.panel-title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
}

.panel-subtitle {
  margin: 0.15rem 0 0;
  font-size: 0.84rem;
  color: var(--text-secondary);
}

.toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.filter-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 0.2rem;
  gap: 0.2rem;
}

.filter-tab {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  padding: 0.38rem 0.72rem;
  font-size: 0.82rem;
  font-weight: 600;
  border-radius: 4px;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.filter-tab.active {
  background: var(--bg-surface);
  color: var(--accent);
  box-shadow: var(--shadow-sm);
}

.sort-control {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.sort-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.sort-select {
  padding: 0.42rem 0.65rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: 0.84rem;
  background: #ffffff;
  color: var(--text-primary);
}

.state-box {
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--text-secondary);
  background: var(--bg-subtle);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: 0.92rem;
}

.table-scroll {
  overflow-x: auto;
}

.orders-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.orders-table th {
  padding: 0.75rem 0.75rem;
  font-size: 0.76rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  border-bottom: 2px solid var(--border-color);
  white-space: nowrap;
}

.orders-table td {
  padding: 0.85rem 0.75rem;
  border-bottom: 1px solid var(--border-color);
  vertical-align: middle;
}

.orders-table tbody tr:hover {
  background: var(--bg-subtle);
}

.num-col {
  text-align: right;
}

.tabular {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.order-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

.product-name {
  font-weight: 600;
  color: var(--text-primary);
  min-width: 180px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}

.status-pending {
  background: var(--warning-soft);
  color: #b45309;
  border: 1px solid #fde68a;
}

.status-progress {
  background: var(--accent-soft);
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.status-completed {
  background: var(--success-soft);
  color: #047857;
  border: 1px solid #a7f3d0;
}

.actions-col {
  text-align: right;
  white-space: nowrap;
}

.btn-action {
  padding: 0.42rem 0.78rem;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 600;
  border: 1px solid transparent;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.btn-start {
  background: var(--accent);
  color: #ffffff;
}

.btn-start:hover:not(:disabled) {
  background: var(--accent-hover);
}

.btn-complete {
  background: var(--success);
  color: #ffffff;
}

.btn-complete:hover:not(:disabled) {
  background: #047857;
}

.btn-reopen {
  background: var(--bg-subtle);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.btn-reopen:hover:not(:disabled) {
  background: #e2e8f0;
}

@media (max-width: 767px) {
  .panel {
    padding: 1rem;
  }

  .orders-table th,
  .orders-table td {
    padding: 0.65rem 0.55rem;
    font-size: 0.84rem;
  }
}
</style>
