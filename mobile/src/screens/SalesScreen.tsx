import { useState } from 'react';
import { InvoiceDetailScreen } from './sales/InvoiceDetailScreen';
import { InvoicesListScreen } from './sales/InvoicesListScreen';
import { PaymentDetailScreen } from './sales/PaymentDetailScreen';
import { PaymentsListScreen } from './sales/PaymentsListScreen';
import { QuotationDetailScreen } from './sales/QuotationDetailScreen';
import { QuotationsListScreen } from './sales/QuotationsListScreen';
import { SalesHomeScreen } from './sales/SalesHomeScreen';
import { SalesOrderDetailScreen } from './sales/SalesOrderDetailScreen';
import { SalesOrdersListScreen } from './sales/SalesOrdersListScreen';
import type { SalesRoute } from './sales/types';

const BACK_LABELS: Record<SalesRoute['name'], string> = {
  home: 'Sales',
  quotations: 'Quotations',
  quotation: 'Quotations',
  orders: 'Sales Orders',
  order: 'Sales Orders',
  invoices: 'Invoices',
  invoice: 'Invoices',
  payments: 'Payments',
  payment: 'Payments',
};

export function SalesScreen() {
  const [stack, setStack] = useState<SalesRoute[]>([{ name: 'home' }]);
  const route = stack[stack.length - 1];
  const previous = stack.length > 1 ? stack[stack.length - 2] : null;
  const backLabel = previous ? BACK_LABELS[previous.name] : 'Sales';

  const navigate = (next: SalesRoute) => setStack((current) => [...current, next]);
  const back = () =>
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));

  switch (route.name) {
    case 'home':
      return <SalesHomeScreen navigate={navigate} />;
    case 'quotations':
      return <QuotationsListScreen back={back} navigate={navigate} />;
    case 'quotation':
      return (
        <QuotationDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'orders':
      return <SalesOrdersListScreen back={back} navigate={navigate} />;
    case 'order':
      return (
        <SalesOrderDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'invoices':
      return <InvoicesListScreen back={back} navigate={navigate} />;
    case 'invoice':
      return (
        <InvoiceDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'payments':
      return <PaymentsListScreen back={back} navigate={navigate} />;
    case 'payment':
      return (
        <PaymentDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
  }
}
