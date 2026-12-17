<template>
  <div class="priority-wrapper">
    <span
      class="priority-pill"
      :class="levelClass"
      :title="reason"
      :aria-label="`AI Priority ${level}, score ${score} out of 100. ${reason}`"
    >
      <span class="priority-score">{{ score }}</span>
      <span class="priority-divider" aria-hidden="true">·</span>
      <span class="priority-level">{{ level }}</span>
    </span>
    <span v-if="reason" class="priority-reason">{{ reason }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  score: {
    type: Number,
    required: true,
  },
  level: {
    type: String,
    required: true,
  },
  reason: {
    type: String,
    default: '',
  },
});

const levelClass = computed(() => {
  switch (props.level) {
    case 'Critical':
      return 'level-critical';
    case 'High':
      return 'level-high';
    case 'Medium':
      return 'level-medium';
    default:
      return 'level-low';
  }
});
</script>

<style scoped>
.priority-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
}

.priority-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  width: fit-content;
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border: 1px solid transparent;
}

.priority-divider {
  opacity: 0.65;
}

.priority-reason {
  font-size: 0.74rem;
  color: var(--text-muted);
  line-height: 1.3;
}

.level-critical {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}

.level-high {
  background: #fff7ed;
  color: #c2410c;
  border-color: #fed7aa;
}

.level-medium {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}

.level-low {
  background: #f8fafc;
  color: #475569;
  border-color: #cbd5e1;
}
</style>
