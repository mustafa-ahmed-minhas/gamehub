import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmLead } from '../../services/crm';
import type { CrmDetailProps } from './types';
import {
  CrmActivityList,
  CrmEmpty,
  CrmErrorCard,
  CrmInfoRow,
  CrmLinkButton,
  CrmLoading,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  formatDateOnly,
  formatDateTime,
  leadStatusTone,
  useCrmData,
} from './ui';

export function LeadDetailScreen({ id, navigate, back, backLabel }: CrmDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchCrmLead(id),
    [id],
    'That lead could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Lead" onBack={back} title="Lead" />
        <CrmLoading label="Loading lead…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Lead" onBack={back} title="Lead" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const lead = state.data;
  const hasContact =
    lead.email !== null ||
    lead.phone !== null ||
    lead.whatsAppNumber !== null ||
    lead.organizationName !== null;
  const hasInterest =
    lead.sportName !== null ||
    lead.facilityName !== null ||
    lead.courtName !== null ||
    lead.membershipPlanName !== null ||
    lead.preferredDate !== null ||
    lead.preferredStartTime !== null ||
    lead.expectedPlayerCount !== null;
  const hasNotes =
    lead.qualificationNotes !== null ||
    lead.disqualificationReason !== null ||
    lead.internalNotes !== null ||
    lead.tags !== null;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={`${lead.source} · ${lead.serviceInterest} · ${lead.daysOpen} day${lead.daysOpen === 1 ? '' : 's'} open`}
        eyebrow={lead.leadNumber}
        icon="person-add-outline"
        meta={
          <>
            <StatusBadge label={lead.status} tone={leadStatusTone(lead.status)} />
            <StatusBadge
              label={lead.priority}
              tone={lead.priority === 'High' || lead.priority === 'Urgent' ? 'warning' : 'neutral'}
            />
            {lead.isWebsiteInquiry ? <StatusBadge label="Website inquiry" tone="neutral" /> : null}
            {lead.isConverted ? <StatusBadge label="Converted" tone="success" /> : null}
          </>
        }
        onBack={back}
        title={lead.customerName}
      />

      <CrmSection caption="How to reach this lead" title="Contact">
        {hasContact ? (
          <>
            <CrmInfoRow first label="Email" value={lead.email} />
            <CrmInfoRow label="Primary phone" value={lead.phone} />
            <CrmInfoRow label="WhatsApp" value={lead.whatsAppNumber} />
            <CrmInfoRow label="Organisation" value={lead.organizationName} />
          </>
        ) : (
          <CrmEmpty>No contact details have been captured for this lead.</CrmEmpty>
        )}
      </CrmSection>

      <CrmSection caption="What the lead is interested in" title="Interest">
        <CrmInfoRow first label="Service interest" value={lead.serviceInterest} />
        <CrmInfoRow label="Sport" value={lead.sportName} />
        <CrmInfoRow label="Facility" value={lead.facilityName} />
        <CrmInfoRow label="Court" value={lead.courtName} />
        <CrmInfoRow label="Membership plan" value={lead.membershipPlanName} />
        <CrmInfoRow
          label="Preferred date"
          value={lead.preferredDate ? formatDateOnly(lead.preferredDate) : null}
        />
        <CrmInfoRow label="Preferred start" value={lead.preferredStartTime} />
        <CrmInfoRow
          label="Expected players"
          value={lead.expectedPlayerCount === null ? null : `${lead.expectedPlayerCount}`}
        />
        {hasInterest ? null : <CrmEmpty>No additional preferences were recorded.</CrmEmpty>}
      </CrmSection>

      <CrmSection caption="Ownership, follow-ups and lifecycle dates" title="Pipeline">
        <CrmInfoRow first label="Assigned to" value={lead.assignedTo} />
        <CrmInfoRow label="Next follow-up" value={formatDateTime(lead.nextFollowUpAtUtc) || null} />
        <CrmInfoRow label="Last contacted" value={formatDateTime(lead.lastContactedAtUtc) || null} />
        <CrmInfoRow label="Created" value={formatDateTime(lead.createdAtUtc)} />
        <CrmInfoRow label="Qualified" value={formatDateTime(lead.qualifiedAtUtc) || null} />
        <CrmInfoRow label="Converted" value={formatDateTime(lead.convertedAtUtc) || null} />
        <CrmInfoRow label="Disqualified" value={formatDateTime(lead.disqualifiedAtUtc) || null} />
      </CrmSection>

      {lead.isWebsiteInquiry ? (
        <CrmSection caption="Submitted through the public website" title="Website Inquiry">
          <CrmInfoRow first label="Reference" value={lead.publicReferenceNumber} />
          <CrmInfoRow label="Subject" value={lead.inquirySubject} />
          <CrmNote label="Inquiry details" text={lead.inquiryDetails} />
        </CrmSection>
      ) : null}

      {hasNotes ? (
        <CrmSection caption="Qualification and internal context" title="Notes">
          <CrmNote label="Qualification notes" text={lead.qualificationNotes} />
          <CrmNote label="Disqualification reason" text={lead.disqualificationReason} />
          <CrmNote label="Internal notes" text={lead.internalNotes} />
          <CrmNote label="Tags" text={lead.tags} />
        </CrmSection>
      ) : null}

      <CrmSection
        caption="Calls, messages, meetings and scheduled tasks"
        right={<StatusBadge label={`${lead.activities.length}`} tone="neutral" />}
        title="Activity History"
      >
        <CrmActivityList activities={lead.activities} />
      </CrmSection>

      {lead.customerId !== null || lead.convertedOpportunityId !== null ? (
        <CrmSection caption="Jump to records linked to this lead" title="Related Records">
          {lead.customerId !== null ? (
            <CrmLinkButton
              detail={lead.customerCode ?? 'Open the customer profile'}
              icon="person-circle-outline"
              label="Customer profile"
              onPress={() => navigate({ name: 'customer', id: lead.customerId as number })}
            />
          ) : null}
          {lead.convertedOpportunityId !== null ? (
            <CrmLinkButton
              detail="Track the deal created from this lead"
              icon="briefcase-outline"
              label="Converted opportunity"
              onPress={() =>
                navigate({ name: 'opportunity', id: lead.convertedOpportunityId as number })
              }
            />
          ) : null}
        </CrmSection>
      ) : null}
    </CrmScroll>
  );
}
