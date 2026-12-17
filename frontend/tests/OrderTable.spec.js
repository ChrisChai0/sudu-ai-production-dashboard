import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderTable from '../src/components/OrderTable.vue';

const sampleOrders = [
  {
    id: 1,
    order_code: 'ORD-1001',
    product_name: 'CNC Precision Gearbox Housing',
    quantity: 1200,
    status: 'Pending',
    due_date: '2026-12-17',
    priorityScore: 97,
    priorityLevel: 'Critical',
    priorityReason: 'Due in 1 day · Peak batch size (1200 units)',
  },
  {
    id: 2,
    order_code: 'ORD-1002',
    product_name: 'Industrial Servo Motor Rotor',
    quantity: 650,
    status: 'In Progress',
    due_date: '2026-12-18',
    priorityScore: 85,
    priorityLevel: 'Critical',
    priorityReason: 'Due in 2 days · High batch size (650 units)',
  },
];

describe('OrderTable.vue', () => {
  it('renders required table columns, order rows, and AI priority badges', () => {
    const wrapper = mount(OrderTable, {
      props: {
        orders: sampleOrders,
        statusFilter: 'All',
        sortBy: 'priority',
      },
    });

    const headerTexts = wrapper.findAll('thead th').map((th) => th.text().trim());
    expect(headerTexts).toEqual(
      expect.arrayContaining([
        'Order ID',
        'Product Name',
        'Quantity',
        'AI Priority',
        'Status',
        'Due Date',
        'Actions',
      ])
    );

    const text = wrapper.text();
    expect(text).toContain('ORD-1001');
    expect(text).toContain('CNC Precision Gearbox Housing');
    expect(text).toContain('1,200');
    expect(text).toContain('Pending');
    expect(text).toContain('2026-12-17');
    expect(text).toContain('97');
    expect(text).toContain('Critical');
  });

  it('emits advance-status with the clicked order when action button is clicked', async () => {
    const wrapper = mount(OrderTable, {
      props: {
        orders: sampleOrders,
      },
    });

    const firstActionBtn = wrapper.find('button[aria-label="Advance status for order ORD-1001"]');
    expect(firstActionBtn.exists()).toBe(true);
    expect(firstActionBtn.text()).toBe('Start Production');

    await firstActionBtn.trigger('click');

    const emitted = wrapper.emitted('advance-status');
    expect(emitted).toBeTruthy();
    expect(emitted).toHaveLength(1);
    expect(emitted[0][0]).toEqual(sampleOrders[0]);
  });
});
