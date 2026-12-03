import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmOpportunity } from '../../services/crm';
import type { CrmDetailProps } from './types';
import {
  CrmActivityList,
  CrmErrorCard,
  CrmInfoRow,
  CrmLinkButton,
  CrmLoading,
  CrmMetricGrid,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  formatDateOnly,
  formatDateTime,
  formatMoneyFull,
  opportunityStageTone,
  useCrmData,
} from './ui';

export function OpportunityDetailScreen({ id, navigate, back, backLabel }: CrmDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchCrmOpportunity(id),
    [id],
    'That opportunity could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero
          backLabel={backLabel}
          eyebrow="CRM · Opportunity"
          onBack={back}
          title="Opportunity"
        />
        <CrmLoading label="Loading opportunity…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero
          backLabel={backLabel}
          eyebrow="CRM · Opportunity"
          onBack={back}
          title="Opportunity"
        />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const opportunity = state.data;
  const customer = opportunity.customer;
  const hasNotes =
    opportunity.customerRequirement !== null ||
    opportunity.proposedSolution !== null ||
    opportunity.competitorInformation !== null ||
    opportunity.lossReason !== null ||
    opportunity.tags !== null;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={`${opportunity.customer?.fullName ?? opportunity.lead.customerName} · ${opportunity.type}`}
        eyebrow={opportunity.opportunityNumber}
        icon="briefcase-outline"
        meta={
          <>
            <StatusBadge
              label={opportunity.stage}
              tone={opportunityStageTone(opportunity.stage, opportunity.isOverdue)}
            />
            {opportunity.isOverdue ? <StatusBadge label="Past close date" tone="danger" /> : null}
            {opportunity.quotationCreated ? (
              <StatusBadge label="Quotation prepared" tone="success" />
            ) : null}
            <StatusBadge
              label={opportunity.isActive ? 'Active' : 'Inactive'}
              tone={opportunity.isActive ? 'neutral' : 'danger'}
            />
          </>
        }
        onBack={back}
        title={opportunity.name}
      />

      <CrmSection caption="Value, likelihood and timing" title="Deal Value">
        <CrmMetricGrid
          items={[
            {
              label: 'Expected value',
              value: formatMoneyFull(opportunity.currencySymbol, opportunity.expectedValue),
            },
            {
              label: 'Weighted value',
              value: formatMoneyFull(opportunity.currencySymbol, opportunity.weightedValue),
            },
            { label: 'Probability', value: `${opportunity.probabilityPercentage}%` },
            {
              label: 'Expected close',
              value: formatDateOnly(opportunity.expectedCloseDate),
            },
          ]}
        />
        <CrmInfoRow first label="Actual close date" value={formatDateOnly(opportunity.actualCloseDate) || null} />
        <CrmInfoRow label="Quotation prepared" value={opportunity.quotationCreated ? 'Yes' : 'No'} />
        <CrmInfoRow label="Assigned to" value={opportunity.assignedTo} />
        <CrmInfoRow
          label="Next follow-up"
          value={formatDateTime(opportunity.nextFollowUpAtUtc) || null}
        />
      </CrmSection>

      <CrmSection caption="Ownership and lifecycle" title="Timeline">
        <CrmInfoRow first label="Created" value={formatDateTime(opportunity.createdAtUtc)} />
        <CrmInfoRow label="Last updated" value={formatDateTime(opportunity.updatedAtUtc) || null} />
        <CrmInfoRow label="Won" value={formatDateTime(opportunity.wonAtUtc) || null} />
        <CrmInfoRow label="Lost" value={formatDateTime(opportunity.lostAtUtc) || null} />
        <CrmInfoRow label="Sport" value={opportunity.sportName} />
        <CrmInfoRow label="Facility" value={opportunity.facilityName} />
        <CrmInfoRow label="Court" value={opportunity.courtName} />
        <CrmInfoRow label="Membership plan" value={opportunity.membershipPlanName} />
      </CrmSection>

      {hasNotes ? (
        <CrmSection caption="What the customer needs and how it is being solved" title="Deal Notes">
          <CrmNote label="Customer requirement" text={opportunity.customerRequirement} />
          <CrmNote label="Proposed solution" text={opportunity.proposedSolution} />
          <CrmNote label="Competitor information" text={opportunity.competitorInformation} />
          <CrmNote label="Loss reason" text={opportunity.lossReason} />
          <CrmNote label="Tags" text={opportunity.tags} />
        </CrmSection>
      ) : null}

      <CrmSection
        caption="Calls, messages, meetings and scheduled tasks"
        right={<StatusBadge label={`${opportunity.activities.length}`} tone="neutral" />}
        title="Activity History"
      >
        <CrmActivityList activities={opportunity.activities} />
      </CrmSection>

      <CrmSection caption="The people and records behind this deal" title="Related Records">
        <CrmLinkButton
          detail={`${opportunity.lead.leadNumber} · ${opportunity.lead.customerName} · ${opportunity.lead.status}`}
          icon="person-add-outline"
          label="Source lead"
          onPress={() => navigate({ name: 'lead', id: opportunity.lead.id })}
        />
        {customer ? (
          <CrmLinkButton
            detail={`${customer.customerCode} · ${customer.fullName}`}
            icon="person-circle-outline"
            label="Customer profile"
            onPress={() => navigate({ name: 'customer', id: customer.id })}
          />
        ) : null}
      </CrmSection>
    </CrmScroll>
  );
}
