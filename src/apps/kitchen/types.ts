export type TableStatus = 'clear' | 'ordering' | 'placed';

export type DishModifier =
  | 'Less Spicy'
  | 'Extra Spicy'
  | 'Gluten-Free'
  | 'Vegan'
  | 'Extra Cheese';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  modifier?: DishModifier;
}

export interface TableTicket {
  tableNumber: number;
  tableLabel: string;
  kotNumber: string;
  status: TableStatus;
  tiltDeg: number;
  items: OrderItem[];
  orderedAt: number | null;
}

export interface KdsState {
  tables: TableTicket[];
  nextKotSequence: number;
}
