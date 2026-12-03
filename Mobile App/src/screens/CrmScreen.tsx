import { useState } from 'react';
import { CrmHomeScreen } from './crm/CrmHomeScreen';
import { CustomersListScreen } from './crm/CustomersListScreen';
import { CustomerDetailScreen } from './crm/CustomerDetailScreen';
import { FollowUpDetailScreen } from './crm/FollowUpDetailScreen';
import { FollowUpsScreen } from './crm/FollowUpsScreen';
import { InquiriesListScreen } from './crm/InquiriesListScreen';
import { LeadDetailScreen } from './crm/LeadDetailScreen';
import { LeadsListScreen } from './crm/LeadsListScreen';
import { OpportunitiesListScreen } from './crm/OpportunitiesListScreen';
import { OpportunityDetailScreen } from './crm/OpportunityDetailScreen';
import type { CrmRoute } from './crm/types';

const BACK_LABELS: Record<CrmRoute['name'], string> = {
  home: 'CRM',
  leads: 'Leads',
  lead: 'Lead',
  opportunities: 'Opportunities',
  opportunity: 'Opportunity',
  followups: 'Follow-ups',
  followup: 'Follow-ups',
  customers: 'Customers',
  customer: 'Customer',
  inquiries: 'Inquiries',
};

export function CrmScreen() {
  const [stack, setStack] = useState<CrmRoute[]>([{ name: 'home' }]);
  const route = stack[stack.length - 1];
  const previous = stack.length > 1 ? stack[stack.length - 2] : null;
  const backLabel = previous ? BACK_LABELS[previous.name] : 'CRM';

  const navigate = (next: CrmRoute) => setStack((current) => [...current, next]);
  const back = () =>
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));

  switch (route.name) {
    case 'home':
      return <CrmHomeScreen navigate={navigate} />;
    case 'leads':
      return <LeadsListScreen back={back} navigate={navigate} />;
    case 'lead':
      return (
        <LeadDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'opportunities':
      return <OpportunitiesListScreen back={back} navigate={navigate} />;
    case 'opportunity':
      return (
        <OpportunityDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'followups':
      return <FollowUpsScreen back={back} navigate={navigate} />;
    case 'followup':
      return (
        <FollowUpDetailScreen
          activityId={route.activityId}
          back={back}
          backLabel={backLabel}
          navigate={navigate}
          recordType={route.recordType}
        />
      );
    case 'customers':
      return <CustomersListScreen back={back} navigate={navigate} />;
    case 'customer':
      return (
        <CustomerDetailScreen
          back={back}
          backLabel={backLabel}
          id={route.id}
          navigate={navigate}
        />
      );
    case 'inquiries':
      return <InquiriesListScreen back={back} navigate={navigate} />;
  }
}
