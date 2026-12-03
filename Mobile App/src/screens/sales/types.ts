export type SalesRoute =
  | { name: 'home' }
  | { name: 'quotations' }
  | { name: 'quotation'; id: number }
  | { name: 'orders' }
  | { name: 'order'; id: number }
  | { name: 'invoices' }
  | { name: 'invoice'; id: number }
  | { name: 'payments' }
  | { name: 'payment'; id: number };

export type SalesNavigate = (route: SalesRoute) => void;

export type SalesDetailProps = {
  id: number;
  navigate: SalesNavigate;
  back: () => void;
  backLabel: string;
};

export type SalesListProps = {
  navigate: SalesNavigate;
  back: () => void;
};
