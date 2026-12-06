export interface ApiMenuItem {
  id: number;
  name: string;
  category: string;
  price_inr: number;
  stock_qty: number;
  is_available: boolean;
  in_stock?: boolean;
  low_stock_threshold: number;
  prep_time_minutes: number;
  order_count?: number;
  last_ordered_at?: string | null;
  updated_at?: string;
  aliases?: string[];
}

export interface ApiOrderItem {
  menu_item_id: number;
  name: string;
  quantity: number;
  modifiers: string;
  unit_price_inr: number;
}

export interface ApiOrder {
  id: number;
  table_number: number;
  status: string;
  total_inr: number;
  notes: string;
  call_room_name: string | null;
  created_at: string;
  updated_at: string;
  items: ApiOrderItem[];
}

export interface ApiWaiterOpenTask {
  id: number;
  task_type: 'SERVE_ORDER' | 'ASSISTANCE' | 'WATER_REFILL' | 'BILL_REQUEST' | 'CUSTOM' | string;
  priority: string;
  status: string;
  escalated: boolean;
  notes: string;
  order_id: number | null;
}

export interface ApiWaiterTable {
  table_number: number;
  table_status: string;
  active_call_room: string | null;
  has_active_alert: boolean;
  occupied_since: string | null;
  last_activity_at: string | null;
  updated_at: string | null;
  open_tasks: ApiWaiterOpenTask[];
}

export interface ApiTableSummary {
  table_number: number;
  status: string;
  active_call_room: string | null;
  has_active_alert: boolean;
  occupied_since: string | null;
  last_activity_at: string | null;
  updated_at: string | null;
  active_order_count: number;
  active_subtotal_inr: number;
}

export interface ApiTableBill {
  table_number: number;
  active_orders: number[];
  items: Array<{
    order_id: number;
    menu_item_id: number;
    name: string;
    quantity: number;
    unit_price_inr: number;
    line_total_inr: number;
    modifiers: string;
  }>;
  subtotal_inr: number;
  gst_rate: number;
  gst_inr: number;
  grand_total_inr: number;
}

export interface ApiAdminOverview {
  orders?: {
    active_kitchen_orders?: number;
    delayed_kitchen_orders?: number;
    settled_today?: number;
    settled_subtotal_today_inr?: number;
    settled_total_with_gst_today_inr?: number;
    open_subtotal_inr?: number;
  };
}

export interface ConfirmOrderResponse {
  order_id: number;
  table_number: number;
  status: string;
  total_inr: number;
  notes: string;
  lines: Array<{
    menu_item_id: number;
    item: string;
    qty: number;
    unit_price_inr: number;
    modifiers: string;
  }>;
}

export type FloorZone = 'indoor-a' | 'out' | 'terrace';

export const FLOOR_TABLE_LAYOUT: ReadonlyArray<{
  id: number;
  label: string;
  seats: number;
  zone: FloorZone;
}> = [
  { id: 1, label: 'Table 01', seats: 2, zone: 'indoor-a' },
  { id: 2, label: 'Table 02', seats: 4, zone: 'indoor-a' },
  { id: 3, label: 'Table 03', seats: 4, zone: 'indoor-a' },
  { id: 4, label: 'Table 04', seats: 4, zone: 'indoor-a' },
  { id: 5, label: 'Table 05', seats: 4, zone: 'indoor-a' },
  { id: 6, label: 'Table 06', seats: 2, zone: 'indoor-a' },
  { id: 7, label: 'Table 07', seats: 6, zone: 'out' },
  { id: 8, label: 'Table 08', seats: 4, zone: 'out' },
  { id: 9, label: 'Table 09', seats: 2, zone: 'out' },
  { id: 10, label: 'Table 10', seats: 2, zone: 'terrace' },
  { id: 11, label: 'Table 11', seats: 4, zone: 'terrace' },
  { id: 12, label: 'Table 12', seats: 6, zone: 'terrace' },
];

export function formatTableLabel(tableNumber: number): string {
  return `Table ${String(tableNumber).padStart(2, '0')}`;
}

export function getQueryTableNumber(defaultTable = 4): number {
  if (typeof window === 'undefined') return defaultTable;
  const raw = Number(new URLSearchParams(window.location.search).get('table'));
  if (Number.isInteger(raw) && raw >= 1 && raw <= 30) return raw;
  return defaultTable;
}

export async function fetchApiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export function fetchBackendMenu(): Promise<{ menu: ApiMenuItem[]; count: number }> {
  return fetchApiJson('/api/v1/menu');
}

export function fetchKitchenOrders(): Promise<{ orders: ApiOrder[]; count: number }> {
  return fetchApiJson('/api/v1/kitchen/orders');
}

export function fetchOrdersList(limit = 200): Promise<{ orders: ApiOrder[]; count: number }> {
  return fetchApiJson(`/api/v1/orders?limit=${limit}`);
}

export function confirmBackendOrder(payload: {
  table_number: number;
  items: Array<{ menu_item_id: number; quantity: number; modifiers?: string }>;
  notes?: string;
  call_room_name?: string | null;
}): Promise<ConfirmOrderResponse> {
  return fetchApiJson('/api/v1/orders/confirm', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateKitchenOrderStatus(
  orderId: number,
  status: 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED'
): Promise<{ status: string; order: ApiOrder }> {
  return fetchApiJson(`/api/v1/kitchen/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateOrderStatusDirect(
  orderId: number,
  status: 'DRAFT' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'SETTLED' | 'CANCELLED'
): Promise<{ status: string; order: ApiOrder }> {
  return fetchApiJson(`/api/v1/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchTableBill(tableNumber: number): Promise<ApiTableBill> {
  return fetchApiJson(`/api/v1/orders/table/${tableNumber}/bill`);
}

export function settleBackendTable(tableNumber: number): Promise<{ status: string } & ApiTableBill> {
  return fetchApiJson(`/api/v1/billing/tables/${tableNumber}/settle`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchWaiterTables(): Promise<{ tables: ApiWaiterTable[]; count: number }> {
  return fetchApiJson('/api/v1/waiter/tables');
}

export function createBackendWaiterTask(payload: {
  table_number: number;
  task_type: 'SERVE_ORDER' | 'ASSISTANCE' | 'WATER_REFILL' | 'BILL_REQUEST' | 'CUSTOM';
  order_id?: number | null;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  notes?: string;
}): Promise<{ status: string; task: ApiWaiterOpenTask & { id: number } }> {
  return fetchApiJson('/api/v1/waiter/call', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWaiterTaskStatus(
  taskId: number,
  status: 'PENDING' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
): Promise<{ status: string; task: ApiWaiterOpenTask }> {
  return fetchApiJson(`/api/v1/waiter/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchBackendTables(): Promise<{ tables: ApiTableSummary[]; count: number }> {
  return fetchApiJson('/api/v1/tables');
}

export function fetchAdminOverview(): Promise<ApiAdminOverview> {
  return fetchApiJson('/api/v1/admin/overview');
}

export function parseModifiersList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Subscribe to named SSE events on a Servox EventSource channel with fail-safe cleanup.
 */
export function subscribeSseEvents(
  url: string,
  handlers: Record<string, (data: unknown) => void>
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => undefined;
  }

  let closed = false;
  const source = new EventSource(url);

  for (const [eventName, handler] of Object.entries(handlers)) {
    source.addEventListener(eventName, (evt) => {
      if (closed) return;
      try {
        const parsed = evt instanceof MessageEvent && evt.data ? JSON.parse(evt.data) : null;
        handler(parsed);
      } catch {
        handler(null);
      }
    });
  }

  return () => {
    closed = true;
    source.close();
  };
}
