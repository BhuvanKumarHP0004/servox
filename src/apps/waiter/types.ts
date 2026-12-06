export type WaiterState = 'collect' | 'bill' | 'ordering' | 'normal';

export type Zone = 'indoor-a' | 'out' | 'terrace';

export interface OrderLine {
  id: string;
  qty: number;
  name: string;
  modifiers: string[];
}

export interface TableData {
  id: number;
  label: string;
  zone: Zone;
  state: WaiterState;
  seats: number;
  covers: number;
  items: OrderLine[];
  seatedAt: number | null;
  lastServedAt: number | null;
  billAmount: number | null;
  vacant: boolean;
  serveTaskIds?: number[];
  billTaskIds?: number[];
  readyOrderIds?: number[];
}

export interface ToastItem {
  id: string;
  tableId: number;
  message: string;
}

export interface ZoneMeta {
  id: Zone;
  title: string;
  sectionId: string;
}
