export type CrmRoute =
  | { name: 'home' }
  | { name: 'leads' }
  | { name: 'lead'; id: number }
  | { name: 'opportunities' }
  | { name: 'opportunity'; id: number }
  | { name: 'followups' }
  | { name: 'followup'; recordType: string; activityId: number }
  | { name: 'customers' }
  | { name: 'customer'; id: number }
  | { name: 'inquiries' };

export type CrmNavigate = (route: CrmRoute) => void;

export type CrmDetailProps = {
  id: number;
  navigate: CrmNavigate;
  back: () => void;
  backLabel: string;
};

export type CrmListProps = {
  navigate: CrmNavigate;
  back: () => void;
};
