import { StatusBadge, type StatusTone } from '../../components/StatusBadge';
import { fetchCrmFollowUps, type CrmFollowUpListItem } from '../../services/crm';
import type { CrmListProps, CrmNavigate } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmLoading,
  CrmNavRow,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  formatDateTime,
  useCrmData,
} from './ui';

const GROUPS = [
  {
    key: 'overdue',
    title: 'Overdue',
    caption: 'Past their scheduled follow-up time',
    badge: 'Overdue',
    tone: 'danger' as StatusTone,
  },
  {
    key: 'dueToday',
    title: 'Due Today',
    caption: 'Still scheduled for later today',
    badge: 'Today',
    tone: 'warning' as StatusTone,
  },
  {
    key: 'upcoming',
    title: 'Upcoming',
    caption: 'Scheduled beyond today',
    badge: 'Upcoming',
    tone: 'neutral' as StatusTone,
  },
] as const;

function FollowUpGroup({
  title,
  caption,
  badge,
  tone,
  items,
  navigate,
}: {
  title: string;
  caption: string;
  badge: string;
  tone: StatusTone;
  items: readonly CrmFollowUpListItem[];
  navigate: CrmNavigate;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <CrmSection
      caption={caption}
      right={<StatusBadge label={`${items.length}`} tone={tone} />}
      title={title}
    >
      {items.map((item, index) => (
        <CrmNavRow
          key={`${item.recordType}-${item.activityId}`}
          detail={`${item.recordType} ${item.number} · ${item.customer}`}
          extra={`${item.activityType} · ${formatDateTime(item.dueAtUtc)}`}
          icon="alarm-outline"
          last={index === items.length - 1}
          onPress={() =>
            navigate({
              name: 'followup',
              recordType: item.recordType,
              activityId: item.activityId,
            })
          }
          right={<StatusBadge label={badge} tone={tone} />}
          title={item.subject}
        />
      ))}
    </CrmSection>
  );
}

export function FollowUpsScreen({ navigate, back }: CrmListProps) {
  const { state, retry } = useCrmData(
    () => fetchCrmFollowUps(),
    [],
    'Follow-ups could not be loaded. Please try again.',
  );

  const total =
    state.status === 'ready'
      ? state.data.overdueCount + state.data.dueTodayCount + state.data.upcomingCount
      : 0;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="CRM"
        description="Scheduled lead and opportunity activities grouped by urgency."
        eyebrow="CRM · Follow-ups"
        icon="alarm-outline"
        meta={
          state.status === 'ready' ? (
            <>
              <StatusBadge label={`${state.data.overdueCount} overdue`} tone="danger" />
              <StatusBadge label={`${state.data.dueTodayCount} due today`} tone="warning" />
              <StatusBadge label={`${state.data.upcomingCount} upcoming`} tone="neutral" />
            </>
          ) : undefined
        }
        onBack={back}
        title="Follow-ups"
      />

      {state.status === 'loading' ? <CrmLoading label="Loading follow-ups…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        total === 0 ? (
          <CrmSection caption="Nothing needs attention right now" title="All Caught Up">
            <CrmEmpty>
              No pending follow-ups. New lead and opportunity activities will appear here when
              scheduled.
            </CrmEmpty>
          </CrmSection>
        ) : (
          <>
            {GROUPS.map((group) => {
              const items =
                group.key === 'overdue'
                  ? state.data.overdue
                  : group.key === 'dueToday'
                    ? state.data.dueToday
                    : state.data.upcoming;
              return (
                <FollowUpGroup
                  key={group.key}
                  badge={group.badge}
                  caption={group.caption}
                  items={items}
                  navigate={navigate}
                  title={group.title}
                  tone={group.tone}
                />
              );
            })}
          </>
        )
      ) : null}
    </CrmScroll>
  );
}
