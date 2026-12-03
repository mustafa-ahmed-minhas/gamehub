import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { SummaryCard } from '../../components/SummaryCard';
import { fetchCrmOpportunities } from '../../services/crm';
import { colors, fonts, radii, spacing } from '../../theme';
import type { CrmListProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmFilterChips,
  CrmLoading,
  CrmNavRow,
  CrmPageHero,
  CrmPager,
  CrmScroll,
  CrmSearchField,
  CrmSection,
  formatDateOnly,
  formatMoney,
  opportunityStageTone,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from './ui';

const STAGE_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All stages' },
  { key: 'Qualification', label: 'Qualification' },
  { key: 'NeedsAnalysis', label: 'Needs Analysis' },
  { key: 'ProposalPreparation', label: 'Proposal Prep' },
  { key: 'ProposalSent', label: 'Proposal Sent' },
  { key: 'Negotiation', label: 'Negotiation' },
  { key: 'OnHold', label: 'On Hold' },
  { key: 'Won', label: 'Won' },
  { key: 'Lost', label: 'Lost' },
];

export function OpportunitiesListScreen({ navigate, back }: CrmListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [stage, setStage] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, stage]);

  const { state, retry } = useCrmData(
    () =>
      fetchCrmOpportunities({
        search: term || undefined,
        stage: stage || undefined,
        page,
        pageSize: 10,
      }),
    [term, stage, page],
    'Opportunities could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="CRM"
        description="Pipeline value, weighted forecast and every deal by stage."
        eyebrow="CRM · Opportunities"
        icon="briefcase-outline"
        onBack={back}
        title="Opportunities"
      />

      {state.status === 'loading' ? <CrmLoading label="Loading opportunities…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <SummaryCard
                badge={`${state.data.summary.overdueCount} overdue`}
                caption="Active deals in the pipeline"
                icon="briefcase-outline"
                label="Open Deals"
                style={styles.gridCard}
                tone={state.data.summary.overdueCount > 0 ? 'danger' : 'success'}
                value={`${state.data.summary.openCount}`}
              />
              <SummaryCard
                badge="Open"
                caption="Total expected value"
                icon="trending-up-outline"
                label="Pipeline Value"
                style={styles.gridCard}
                tone="neutral"
                value={formatMoney(state.data.currencySymbol, state.data.summary.pipelineValue)}
              />
            </View>
            <View style={styles.gridRow}>
              <SummaryCard
                badge="Forecast"
                caption="Probability-weighted value"
                icon="stats-chart-outline"
                label="Weighted"
                style={styles.gridCard}
                tone="neutral"
                value={formatMoney(state.data.currencySymbol, state.data.summary.weightedPipeline)}
              />
              <SummaryCard
                badge={state.data.summary.overdueCount > 0 ? 'Review' : 'On track'}
                caption="Past expected close date"
                icon="time-outline"
                label="Overdue Deals"
                style={styles.gridCard}
                tone={state.data.summary.overdueCount > 0 ? 'danger' : 'success'}
                value={`${state.data.summary.overdueCount}`}
              />
            </View>
          </View>

          <CrmSection caption="Open deals by stage · tap to filter" title="Pipeline Overview">
            <ScrollView
              contentContainerStyle={styles.stageRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <StageTile
                active={stage === ''}
                count={state.data.summary.openCount}
                label="All open"
                onPress={() => setStage('')}
                value={formatMoney(state.data.currencySymbol, state.data.summary.pipelineValue)}
              />
              {state.data.pipeline.map((item) => (
                <StageTile
                  key={item.stage}
                  active={stage === item.stage}
                  count={item.count}
                  label={item.label}
                  onPress={() => setStage(stage === item.stage ? '' : item.stage)}
                  value={formatMoney(state.data.currencySymbol, item.value)}
                />
              ))}
            </ScrollView>
          </CrmSection>

          <CrmSearchField
            onChangeText={setSearch}
            placeholder="Search deal, number, lead or tags"
            value={search}
          />
          <CrmFilterChips onChange={setStage} options={STAGE_FILTERS} value={stage} />

          <CrmSection
            caption="Tap a deal to open its full record"
            right={<StatusBadge label={`${state.data.totalRecords} matched`} tone="neutral" />}
            title="Deal Directory"
          >
            {state.data.items.length === 0 ? (
              <CrmEmpty>
                No opportunities match this search. Try a different stage or search term.
              </CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.items.map((item, index) => (
                  <CrmNavRow
                    key={item.id}
                    detail={`${item.opportunityNumber} · ${item.customerName} · ${formatMoney(state.data.currencySymbol, item.expectedValue)}`}
                    extra={
                      item.isOverdue
                        ? `Past close date · ${item.probabilityPercentage}% probability`
                        : `Closes ${formatDateOnly(item.expectedCloseDate)} · ${item.probabilityPercentage}% probability`
                    }
                    icon="briefcase-outline"
                    last={index === state.data.items.length - 1}
                    onPress={() => navigate({ name: 'opportunity', id: item.id })}
                    right={
                      <StatusBadge
                        label={item.stage}
                        tone={opportunityStageTone(item.stage, item.isOverdue)}
                      />
                    }
                    title={item.name}
                  />
                ))}
              </View>
            )}

            <CrmPager
              onNext={() => setPage((value) => Math.min(value + 1, state.data.totalPages))}
              onPrevious={() => setPage((value) => Math.max(1, value - 1))}
              page={state.data.page}
              totalPages={state.data.totalPages}
              totalRecords={state.data.totalRecords}
            />
          </CrmSection>
        </>
      ) : null}
    </CrmScroll>
  );
}

function StageTile({
  label,
  count,
  value,
  active,
  onPress,
}: {
  label: string;
  count: number;
  value: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.stageTile, active && styles.stageTileActive]}
    >
      <Text style={[styles.stageLabel, active && styles.stageLabelActive]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.stageCount, active && styles.stageCountActive]}>{count}</Text>
      <Text style={[styles.stageValue, active && styles.stageValueActive]} numberOfLines={1}>
        {value}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  stageRow: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingRight: spacing.md,
  },
  stageTile: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    minWidth: 96,
    padding: spacing.md,
  },
  stageTileActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  stageLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  stageLabelActive: {
    color: colors.onGold,
  },
  stageCount: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 22,
    includeFontPadding: false,
    lineHeight: 25,
    marginTop: 4,
  },
  stageCountActive: {
    color: colors.onGold,
  },
  stageValue: {
    color: colors.goldSoft,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9.5,
    marginTop: 1,
  },
  stageValueActive: {
    color: colors.onGold,
  },
  list: {
    marginTop: 4,
  },
});
