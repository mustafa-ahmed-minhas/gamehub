import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PreviewNotice } from '../../components/PreviewNotice';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge';
import { SummaryCard } from '../../components/SummaryCard';
import type { IconName } from '../../navigation/tabs';
import { CrmError, fetchCrmOverview, type CrmOverview } from '../../services/crm';
import { colors, fonts, gradients, letterSpacings, radii, spacing } from '../../theme';
import type { CrmNavigate } from './types';
import {
  CrmErrorCard,
  CrmLoading,
  CrmNavRow,
  CrmScroll,
  CrmSection,
  formatDateOnly,
  formatDateTime,
  formatMoney,
  leadStatusTone,
  opportunityStageTone,
  timeAgo,
} from './ui';

type CrmResult =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: CrmOverview };

type CardData = {
  icon: IconName;
  label: string;
  value: string;
  caption: string;
  badge: string;
  tone: StatusTone;
};

function buildCards(data: CrmOverview): readonly CardData[] {
  const { metrics, currencySymbol } = data;

  return [
    {
      icon: 'person-add-outline',
      label: 'Open Leads',
      value: `${metrics.openLeads}`,
      caption: `${metrics.newLeads} new · ${metrics.qualifiedLeads} qualified`,
      badge: metrics.newWebsiteInquiries > 0 ? `${metrics.newWebsiteInquiries} web` : 'Clear',
      tone: metrics.newWebsiteInquiries > 0 ? 'warning' : 'success',
    },
    {
      icon: 'briefcase-outline',
      label: 'Pipeline',
      value: formatMoney(currencySymbol, metrics.pipelineValue),
      caption: `${metrics.openOpportunities} open · ${formatMoney(currencySymbol, metrics.weightedPipeline)} weighted`,
      badge: `${metrics.wonOpportunities} won`,
      tone: 'success',
    },
    {
      icon: 'alarm-outline',
      label: 'Overdue Follow-ups',
      value: `${metrics.overdueFollowUps}`,
      caption: `${metrics.followUpsDueToday} due today`,
      badge: metrics.overdueFollowUps > 0 ? 'Overdue' : 'On track',
      tone: metrics.overdueFollowUps > 0 ? 'danger' : 'success',
    },
    {
      icon: 'people-outline',
      label: 'Active Customers',
      value: `${metrics.activeCustomers}`,
      caption: `${metrics.convertedLeads} converted · ${metrics.conversionRate}% conversion`,
      badge: 'Profiles',
      tone: 'neutral',
    },
  ];
}

export function CrmHomeScreen({ navigate }: { navigate: CrmNavigate }) {
  const { width } = useWindowDimensions();
  const [result, setResult] = useState<CrmResult>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // The tab unmounts this screen, so a revisit always refreshes the figures.
  useEffect(() => {
    let active = true;
    setResult({ status: 'loading' });

    fetchCrmOverview()
      .then((data) => {
        if (active) {
          setResult({ status: 'ready', data });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setResult({
          status: 'error',
          message:
            error instanceof CrmError
              ? error.message
              : 'CRM data could not be loaded. Please try again.',
        });
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const titleSize = Math.min(48, Math.max(36, Math.round(width * 0.12)));
  const cards = result.status === 'ready' ? buildCards(result.data) : null;

  return (
    <CrmScroll>
      <LinearGradient
        colors={gradients.goldIcon}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.heroIcon}
      >
        <Ionicons color={colors.onGold} name="people-outline" size={28} />
      </LinearGradient>

      <Text style={styles.eyebrow}>CRM overview</Text>
      <Text
        accessibilityRole="header"
        style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 0.95 }]}
      >
        CRM
      </Text>
      <Text style={styles.description}>
        Customer profiles, leads, opportunities and follow-ups — the relationships behind every
        booking.
      </Text>

      <View style={styles.badges}>
        <StatusBadge
          dot
          label={
            result.status === 'ready'
              ? 'Live data'
              : result.status === 'error'
                ? 'Sync failed'
                : 'Syncing'
          }
          tone={result.status === 'error' ? 'danger' : result.status === 'ready' ? 'success' : 'neutral'}
        />
        <StatusBadge label="Read only" tone="neutral" />
      </View>

      <PreviewNotice
        icon="cloud-done-outline"
        label="Read-only overview · synced with your GameHub ERP"
        style={styles.notice}
      />

      {result.status === 'loading' ? <CrmLoading label="Loading live CRM figures…" /> : null}

      {result.status === 'error' ? (
        <CrmErrorCard message={result.message} onRetry={() => setAttempt((value) => value + 1)} />
      ) : null}

      {result.status === 'ready' && cards ? (
        <>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <SummaryCard {...cards[0]} style={styles.gridCard} />
              <SummaryCard {...cards[1]} style={styles.gridCard} />
            </View>
            <View style={styles.gridRow}>
              <SummaryCard {...cards[2]} style={styles.gridCard} />
              <SummaryCard {...cards[3]} style={styles.gridCard} />
            </View>
          </View>

          <CrmSection
            caption="Leads, deals, follow-ups and customer records"
            title="Explore CRM"
          >
            <View style={styles.list}>
              <CrmNavRow
                detail={`${result.data.metrics.openLeads} open · ${result.data.metrics.newLeads} new`}
                icon="person-add-outline"
                onPress={() => navigate({ name: 'leads' })}
                title="Leads"
              />
              <CrmNavRow
                detail={`${result.data.metrics.openOpportunities} open · ${formatMoney(result.data.currencySymbol, result.data.metrics.pipelineValue)} pipeline`}
                icon="briefcase-outline"
                onPress={() => navigate({ name: 'opportunities' })}
                title="Opportunities"
              />
              <CrmNavRow
                detail={`${result.data.metrics.overdueFollowUps} overdue · ${result.data.metrics.followUpsDueToday} due today`}
                icon="alarm-outline"
                onPress={() => navigate({ name: 'followups' })}
                title="Follow-ups"
              />
              <CrmNavRow
                detail={`${result.data.metrics.activeCustomers} active customer profiles`}
                icon="people-outline"
                onPress={() => navigate({ name: 'customers' })}
                title="Customers"
              />
              <CrmNavRow
                detail={`${result.data.metrics.newWebsiteInquiries} new website enquiries`}
                icon="globe-outline"
                last
                onPress={() => navigate({ name: 'inquiries' })}
                title="Website Inquiries"
              />
            </View>
          </CrmSection>

          <CrmSection caption="Latest enquiries entering the funnel" title="Recent Leads">
            {result.data.recentLeads.length === 0 ? (
              <Text style={styles.emptyText}>
                No leads yet. Website enquiries and manual leads will appear here.
              </Text>
            ) : (
              <View style={styles.list}>
                {result.data.recentLeads.map((lead, index) => (
                  <CrmNavRow
                    key={`${lead.leadNumber}-${index}`}
                    detail={`${lead.leadNumber} · ${lead.source} · ${lead.daysOpen}d open`}
                    icon="person-add-outline"
                    last={index === result.data.recentLeads.length - 1}
                    onPress={() => navigate({ name: 'lead', id: lead.id })}
                    right={<StatusBadge label={lead.status} tone={leadStatusTone(lead.status)} />}
                    title={lead.customerName}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <CrmSection caption="Highest-value open deals across the pipeline" title="Opportunities">
            {result.data.openOpportunities.length === 0 ? (
              <Text style={styles.emptyText}>
                No open opportunities. Qualified leads appear here once converted.
              </Text>
            ) : (
              <View style={styles.list}>
                {result.data.openOpportunities.map((opportunity, index) => (
                  <CrmNavRow
                    key={`${opportunity.opportunityNumber}-${index}`}
                    detail={`${opportunity.customerName} · ${formatMoney(result.data.currencySymbol, opportunity.expectedValue)} · ${opportunity.probabilityPercentage}%`}
                    extra={
                      opportunity.isOverdue
                        ? 'Past expected close date'
                        : `Closes ${formatDateOnly(opportunity.expectedCloseDate)}`
                    }
                    icon="briefcase-outline"
                    last={index === result.data.openOpportunities.length - 1}
                    onPress={() => navigate({ name: 'opportunity', id: opportunity.id })}
                    right={
                      <StatusBadge
                        label={opportunity.stage}
                        tone={opportunityStageTone(opportunity.stage, opportunity.isOverdue)}
                      />
                    }
                    title={opportunity.name}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <CrmSection
            caption="Next scheduled activities across leads and opportunities"
            title="Follow-ups"
          >
            {result.data.followUps.length === 0 ? (
              <Text style={styles.emptyText}>
                No follow-ups scheduled. Upcoming lead and opportunity activities will appear
                here.
              </Text>
            ) : (
              <View style={styles.list}>
                {result.data.followUps.map((followUp, index) => (
                  <CrmNavRow
                    key={`${followUp.recordType}-${followUp.activityId}-${index}`}
                    detail={`${followUp.recordType} ${followUp.number} · ${followUp.customer}`}
                    extra={`${formatDateTime(followUp.dueAtUtc)} · ${timeAgo(followUp.dueAtUtc)}`}
                    icon="alarm-outline"
                    last={index === result.data.followUps.length - 1}
                    onPress={() =>
                      navigate({
                        name: 'followup',
                        recordType: followUp.recordType,
                        activityId: followUp.activityId,
                      })
                    }
                    right={
                      <StatusBadge
                        label={followUp.isOverdue ? 'Overdue' : 'Upcoming'}
                        tone={followUp.isOverdue ? 'danger' : 'neutral'}
                      />
                    }
                    title={followUp.subject}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <View style={styles.footerNote}>
            <Ionicons color={colors.goldSoft} name="cloud-done-outline" size={14} />
            <Text style={styles.footerText}>
              Read-only CRM · live from GameHub ERP. Figures refresh each time you open this
              screen.
            </Text>
          </View>
        </>
      ) : null}
    </CrmScroll>
  );
}

const styles = StyleSheet.create({
  heroIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    elevation: 8,
    height: 62,
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: 62,
  },
  eyebrow: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: letterSpacings.eyebrow,
    marginTop: spacing.xl,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    includeFontPadding: false,
    letterSpacing: letterSpacings.display,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  description: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 380,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  notice: {
    marginTop: spacing.lg,
  },
  grid: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridCard: {
    flex: 1,
  },
  list: {
    marginTop: spacing.xs,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 17,
    marginTop: spacing.sm,
  },
  footerNote: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  footerText: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 16,
  },
});
