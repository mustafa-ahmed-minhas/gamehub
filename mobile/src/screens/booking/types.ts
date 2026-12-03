import type { BookingListView } from '../../services/bookings';

export type BookingRoute =
  | { name: 'home' }
  | { name: 'list'; view: BookingListView };

export type BookingNavigate = (route: BookingRoute) => void;

export type BookingListProps = {
  view: BookingListView;
  back: () => void;
};
