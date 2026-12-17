<template>
  <section class="panel" aria-labelledby="create-order-heading">
    <div class="panel-header">
      <div>
        <h2 id="create-order-heading" class="panel-title">Create Production Order</h2>
        <p class="panel-subtitle">
          New orders automatically receive an AI priority score based on batch size and due date.
        </p>
      </div>
    </div>

    <div
      v-if="validationError"
      class="banner banner-error"
      role="alert"
      aria-live="polite"
    >
      {{ validationError }}
    </div>

    <form class="order-form" novalidate @submit.prevent="handleSubmit">
      <div class="form-grid">
        <div class="field">
          <label for="product-name">Product Name</label>
          <input
            id="product-name"
            v-model="productName"
            type="text"
            required
            maxlength="120"
            placeholder="e.g., CNC Titanium Spindle Shaft"
          />
        </div>

        <div class="field">
          <label for="order-quantity">Quantity (units)</label>
          <input
            id="order-quantity"
            v-model="quantity"
            type="number"
            min="1"
            step="1"
            required
            placeholder="e.g., 500"
          />
        </div>

        <div class="field">
          <label for="order-due-date">Due Date</label>
          <input
            id="order-due-date"
            v-model="dueDate"
            type="date"
            required
          />
        </div>

        <div class="field field-submit">
          <button
            type="submit"
            class="btn-submit"
            :disabled="submitting"
          >
            {{ submitting ? 'Scheduling...' : 'Add Production Order' }}
          </button>
        </div>
      </div>
    </form>
  </section>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  submitting: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['create-order']);

const productName = ref('');
const quantity = ref('');
const dueDate = ref('');
const validationError = ref('');

function validateForm() {
  const trimmedName = productName.value.trim();
  if (!trimmedName) {
    return 'Product Name is required.';
  }
  if (trimmedName.length > 120) {
    return 'Product Name must not exceed 120 characters.';
  }

  const qtyNumber = Number(quantity.value);
  if (!quantity.value || !Number.isInteger(qtyNumber) || qtyNumber <= 0) {
    return 'Quantity must be a positive whole number greater than 0.';
  }

  if (!dueDate.value || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.value)) {
    return 'Please select a valid Due Date.';
  }

  return '';
}

function resetForm() {
  productName.value = '';
  quantity.value = '';
  dueDate.value = '';
  validationError.value = '';
}

function handleSubmit() {
  const errorMsg = validateForm();
  if (errorMsg) {
    validationError.value = errorMsg;
    return;
  }

  validationError.value = '';
  emit('create-order', {
    payload: {
      productName: productName.value.trim(),
      quantity: Number(quantity.value),
      dueDate: dueDate.value,
    },
    onSuccess: resetForm,
    onError: (msg) => {
      validationError.value = msg;
    },
  });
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

.panel-header {
  margin-bottom: 1rem;
}

.panel-title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
}

.panel-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.banner-error {
  margin-bottom: 1rem;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 0.86rem;
  font-weight: 500;
}

.form-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr auto;
  gap: 0.9rem;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.32rem;
}

.field label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-primary);
}

.field input {
  width: 100%;
  padding: 0.58rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: 0.92rem;
  background: #ffffff;
  color: var(--text-primary);
}

.field input:focus {
  border-color: var(--accent);
}

.btn-submit {
  padding: 0.62rem 1.15rem;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}

.btn-submit:hover:not(:disabled) {
  background: var(--accent-hover);
}

@media (max-width: 900px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }

  .field-submit {
    grid-column: span 2;
  }

  .btn-submit {
    width: 100%;
  }
}

@media (max-width: 560px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .field-submit {
    grid-column: span 1;
  }
}
</style>
