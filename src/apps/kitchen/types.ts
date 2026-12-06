export type TableStatus = 'clear' | 'ordering' | 'placed';

export type DishModifier =
  | 'Less Spicy'
  | 'Extra Spicy'
  | 'No Onion'
  | 'Jain'
  | 'Vegan';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  modifier?: string;
}

export interface TableTicket {
  tableNumber: number;
  tableLabel: string;
  kotNumber: string;
  status: TableStatus;
  tiltDeg: number;
  items: OrderItem[];
  orderedAt: number | null;
  orderIds?: number[];
}

export interface KdsState {
  tables: TableTicket[];
  nextKotSequence: number;
}
