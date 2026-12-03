import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type TabKey = 'dashboard' | 'crm' | 'sales' | 'bookings';

export type TabDefinition = {
  key: TabKey;
  label: string;
  icon: IconName;
  activeIcon: IconName;
};

export const TABS: readonly TabDefinition[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: 'speedometer-outline',
    activeIcon: 'speedometer',
  },
  {
    key: 'crm',
    label: 'CRM',
    icon: 'people-outline',
    activeIcon: 'people',
  },
  {
    key: 'sales',
    label: 'Sales',
    icon: 'cart-outline',
    activeIcon: 'cart',
  },
  {
    key: 'bookings',
    label: 'Bookings',
    icon: 'calendar-outline',
    activeIcon: 'calendar',
  },
] as const;
