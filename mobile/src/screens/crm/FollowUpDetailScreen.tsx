import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmFollowUp } from '../../services/crm';
import type { CrmNavigate } from './types';
import {
  CrmErrorCard,
  CrmInfoRow,
  CrmLinkButton,
  CrmLoading,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  formatDateTime,
  useCrmData,
} from './ui';

type FollowUpDetailProps = {
  recordType: string;
  activityId: number;
  navigate: CrmNavigate;
  back: () => void;
  backLabel: string;
};

export function FollowUpDetailScreen({
  recordType,
  activityId,
  navigate,
  back,
  backLabel,
}: FollowUpDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchCrmFollowUp(recordType, activityId),
    [recordType, activityId],
    'That follow-up could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Follow-up" onBack={back} title="Follow-up" />
        <CrmLoading label="Loading follow-up…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Follow-up" onBack={back} title="Follow-up" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const followUp = state.data;
  const isLead = followUp.recordType === 'Lead';
  const overdue =
    !followUp.isCompleted &&
    followUp.dueAtUtc !== null &&
    new Date(followUp.dueAtUtc).getTime() < Date.now();

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={`${followUp.activityType}${followUp.dueAtUtc ? ` · due ${formatDateTime(followUp.dueAtUtc)}` : ''}`}
        eyebrow={`${followUp.recordType} ${followUp.parentNumber}`}
        icon="alarm-outline"
        meta={
          <>
            <StatusBadge label={followUp.recordType} tone="neutral" />
            <StatusBadge
              label={followUp.isCompleted ? 'Completed' : overdue ? 'Overdue' : 'Open'}
              tone={followUp.isCompleted ? 'success' : overdue ? 'danger' : 'warning'}
            />
            {followUp.parentStatus ? (
              <StatusBadge label={followUp.parentStatus} tone="neutral" />
            ) : null}
            {followUp.parentStage ? (
              <StatusBadge label={followUp.parentStage} tone="warning" />
            ) : null}
          </>
        }
        onBack={back}
        title={followUp.subject}
      />

      <CrmSection caption="Scheduling and ownership" title="Follow-up Details">
        <CrmInfoRow first label="Activity type" value={followUp.activityType} />
        <CrmInfoRow label="Activity date" value={formatDateTime(followUp.activityDateUtc)} />
        <CrmInfoRow label="Follow-up due" value={formatDateTime(followUp.dueAtUtc) || null} />
        <CrmInfoRow label="Owner" value={followUp.owner} />
        <CrmInfoRow label="Logged by" value={followUp.createdBy} />
        <CrmInfoRow label="Logged at" value={formatDateTime(followUp.createdAtUtc)} />
        <CrmInfoRow label="Last updated" value={formatDateTime(followUp.updatedAtUtc) || null} />
        <CrmInfoRow label="Parent assigned to" value={followUp.parentAssignedTo} />
      </CrmSection>

      {followUp.description ? (
        <CrmSection caption="Notes captured with this activity" title="Notes">
          <CrmNote label="Description" text={followUp.description} />
        </CrmSection>
      ) : null}

      <CrmSection caption="Open the record this follow-up belongs to" title="Related Records">
        {isLead ? (
          <CrmLinkButton
            detail={`${followUp.parentNumber} · ${followUp.parentCustomer}`}
            icon="person-add-outline"
            label="Lead record"
            onPress={() => navigate({ name: 'lead', id: followUp.leadId })}
          />
        ) : (
          <>
            <CrmLinkButton
              detail={`${followUp.parentNumber} · ${followUp.parentCustomer}`}
              icon="briefcase-outline"
              label="Opportunity record"
              onPress={() => navigate({ name: 'opportunity', id: followUp.parentId })}
            />
            <CrmLinkButton
              detail="Open the lead this deal came from"
              icon="person-add-outline"
              label="Source lead"
              onPress={() => navigate({ name: 'lead', id: followUp.leadId })}
            />
          </>
        )}
        {followUp.customerId !== null ? (
          <CrmLinkButton
            detail="Open the full customer profile"
            icon="person-circle-outline"
            label="Customer profile"
            onPress={() => navigate({ name: 'customer', id: followUp.customerId as number })}
          />
        ) : null}
      </CrmSection>
    </CrmScroll>
  );
}
