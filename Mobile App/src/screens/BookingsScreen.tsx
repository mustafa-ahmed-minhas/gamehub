import { useState } from 'react';
import { BookingHomeScreen } from './booking/BookingHomeScreen';
import { BookingListScreen } from './booking/BookingListScreen';
import type { BookingRoute } from './booking/types';

export function BookingsScreen() {
  const [stack, setStack] = useState<BookingRoute[]>([{ name: 'home' }]);
  const route = stack[stack.length - 1];

  const navigate = (next: BookingRoute) => setStack((current) => [...current, next]);
  const back = () =>
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));

  switch (route.name) {
    case 'home':
      return <BookingHomeScreen navigate={navigate} />;
    case 'list':
      return <BookingListScreen back={back} view={route.view} />;
  }
}
