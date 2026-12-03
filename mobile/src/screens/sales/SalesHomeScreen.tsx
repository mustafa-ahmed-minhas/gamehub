import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PreviewNotice } from '../../components/PreviewNotice';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge';
import { SummaryCard } from '../../components/SummaryCard';
import type { IconName } from '../../navigation/tabs';
import { fetchSalesOverview, type SalesOverview } from '../../services/sales';
import { colors, fonts, gradients, letterSpacings, radii, spacing } from '../../theme';
import type { SalesNavigate } from './types';
import {
  CrmErrorCard,
  CrmLoading,
  CrmNavRow,
  CrmScroll,
  CrmSection,
  formatDateOnly,
  formatMoney,
  invoiceStatusTone,
  quotationStatusTone,
  salesOrderStatusTone,
  useCrmData,
} from './ui';

type CardData = {
  icon: IconName;
  label: string;
  value: string;
  caption: string;
  badge: string;
  tone: StatusTone;
};

function buildCards(data: SalesOverview): readonly CardData[] {
  const { metrics, currencySymbol } = data;

  return [
    {
      icon: 'document-text-outline',
      label: 'Quotations',
      value: formatMoney(currencySymbol, metrics.totalQuotedValue),
      caption: `${metrics.openQuotations} open · ${metrics.quotationsExpiringSoon} expiring`,
      badge:
        metrics.quotationsExpiringSoon > 0
          ? `${metrics.quotationsExpiringSoon} expiring`
          : 'On track',
      tone: metrics.quotationsExpiringSoon > 0 ? 'warning' : 'success',
    },
    {
      icon: 'bag-check-outline',
      label: 'Sales Orders',
      value: formatMoney(currencySymbol, metrics.totalOrderValue),
      caption: `${metrics.openSalesOrders} open · ${metrics.ordersReadyForInvoice} ready`,
      badge: 'Orders',
      tone: 'success',
    },
    {
      icon: 'receipt-outline',
      label: 'Invoice Balance',
      value: formatMoney(currencySymbol, metrics.invoiceOutstanding),
      caption: `${metrics.unpaidInvoices} unpaid · ${metrics.overdueInvoices} overdue`,
      badge: metrics.overdueInvoices > 0 ? 'Overdue' : 'Current',
      tone: metrics.overdueInvoices > 0 ? 'danger' : 'success',
    },
    {
      icon: 'wallet-outline',
      label: 'Payments Received',
      value: formatMoney(currencySymbol, metrics.totalReceived),
      caption: `${formatMoney(currencySymbol, metrics.totalInvoiced)} invoiced`,
      badge: 'Recorded',
      tone: 'neutral',
    },
  ];
}

export function SalesHomeScreen({ navigate }: { navigate: SalesNavigate }) {
  const { width } = useWindowDimensions();
  const { state, retry } = useCrmData(
    () => fetchSalesOverview(),
    [],
    'Sales data could not be loaded. Please try again.',
  );

  const titleSize = Math.min(48, Math.max(36, Math.round(width * 0.12)));
  const cards = state.status === 'ready' ? buildCards(state.data) : null;

  return (
    <CrmScroll>
      <LinearGradient
        colors={gradients.goldIcon}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.heroIcon}
      >
        <Ionicons color={colors.onGold} name="cart-outline" size={28} />
      </LinearGradient>

      <Text style={styles.eyebrow}>Sales overview</Text>
      <Text
        accessibilityRole="header"
        style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 0.95 }]}
      >
        Sales
      </Text>
      <Text style={styles.description}>
        Quotations, orders, invoices and payments — the revenue side of your arena, in one place.
      </Text>

      <View style={styles.badges}>
        <StatusBadge
          dot
          label={
            state.status === 'ready'
              ? 'Live data'
              : state.status === 'error'
                ? 'Sync failed'
                : 'Syncing'
          }
          tone={
            state.status === 'error' ? 'danger' : state.status === 'ready' ? 'success' : 'neutral'
          }
        />
        <StatusBadge label="Read only" tone="neutral" />
      </View>

      <PreviewNotice
        icon="cloud-done-outline"
        label="Read-only overview · synced with your GameHub ERP"
        style={styles.notice}
      />

      {state.status === 'loading' ? <CrmLoading label="Loading live sales figures…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' && cards ? (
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

          <CrmSection caption="Quotations, orders, invoices and payments" title="Explore Sales">
            <View style={styles.list}>
              <CrmNavRow
                detail={`${state.data.metrics.openQuotations} open · ${formatMoney(state.data.currencySymbol, state.data.metrics.totalQuotedValue)} quoted`}
                icon="document-text-outline"
                onPress={() => navigate({ name: 'quotations' })}
                title="Quotations"
              />
              <CrmNavRow
                detail={`${state.data.metrics.openSalesOrders} open · ${state.data.metrics.ordersReadyForInvoice} ready for invoice`}
                icon="bag-check-outline"
                onPress={() => navigate({ name: 'orders' })}
                title="Sales Orders"
              />
              <CrmNavRow
                detail={`${state.data.metrics.unpaidInvoices} unpaid · ${state.data.metrics.overdueInvoices} overdue · ${formatMoney(state.data.currencySymbol, state.data.metrics.invoiceOutstanding)} outstanding`}
                icon="receipt-outline"
                onPress={() => navigate({ name: 'invoices' })}
                title="Invoices"
              />
              <CrmNavRow
                detail={`${formatMoney(state.data.currencySymbol, state.data.metrics.totalReceived)} received`}
                icon="wallet-outline"
                last
                onPress={() => navigate({ name: 'payments' })}
                title="Payments"
              />
            </View>
          </CrmSection>

          <CrmSection caption="Newest quotations entering the pipeline" title="Recent Quotations">
            {state.data.recentQuotations.length === 0 ? (
              <Text style={styles.emptyText}>
                No quotations yet. Quotations created in the ERP will appear here.
              </Text>
            ) : (
              <View style={styles.list}>
                {state.data.recentQuotations.map((item, index) => (
                  <CrmNavRow
                    key={`${item.number}-${index}`}
                    detail={`${item.number} · ${formatMoney(item.currencySymbol, item.amount)}`}
                    extra={formatDateOnly(item.date)}
                    icon="document-text-outline"
                    last={index === state.data.recentQuotations.length - 1}
                    onPress={() => navigate({ name: 'quotation', id: item.id })}
                    right={<StatusBadge label={item.status} tone={quotationStatusTone(item.status)} />}
                    title={item.customerName}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <CrmSection caption="Newest sales orders" title="Recent Sales Orders">
            {state.data.recentOrders.length === 0 ? (
              <Text style={styles.emptyText}>
                No sales orders yet. Confirmed quotations and direct orders appear here.
              </Text>
            ) : (
              <View style={styles.list}>
                {state.data.recentOrders.map((item, index) => (
                  <CrmNavRow
                    key={`${item.number}-${index}`}
                    detail={`${item.number} · ${formatMoney(item.currencySymbol, item.amount)}`}
                    extra={formatDateOnly(item.date)}
                    icon="bag-check-outline"
                    last={index === state.data.recentOrders.length - 1}
                    onPress={() => navigate({ name: 'order', id: item.id })}
                    right={<StatusBadge label={item.status} tone={salesOrderStatusTone(item.status)} />}
                    title={item.customerName}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <CrmSection caption="Newest invoices and their payment state" title="Recent Invoices">
            {state.data.recentInvoices.length === 0 ? (
              <Text style={styles.emptyText}>
                No invoices yet. Issued invoices will appear here with their balances.
              </Text>
            ) : (
              <View style={styles.list}>
                {state.data.recentInvoices.map((item, index) => (
                  <CrmNavRow
                    key={`${item.number}-${index}`}
                    detail={`${item.number} · ${formatMoney(item.currencySymbol, item.amount)}`}
                    extra={formatDateOnly(item.date)}
                    icon="receipt-outline"
                    last={index === state.data.recentInvoices.length - 1}
                    onPress={() => navigate({ name: 'invoice', id: item.id })}
                    right={<StatusBadge label={item.status} tone={invoiceStatusTone(item.status)} />}
                    title={item.customerName}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <CrmSection caption="Latest payments recorded against invoices" title="Recent Payments">
            {state.data.recentPayments.length === 0 ? (
              <Text style={styles.emptyText}>
                No payments recorded yet. Receipts against issued invoices appear here.
              </Text>
            ) : (
              <View style={styles.list}>
                {state.data.recentPayments.map((item, index) => (
                  <CrmNavRow
                    key={`${item.number}-${index}`}
                    detail={`${item.number} · ${formatMoney(item.currencySymbol, item.amount)}`}
                    extra={formatDateOnly(item.date)}
                    icon="wallet-outline"
                    last={index === state.data.recentPayments.length - 1}
                    onPress={() => navigate({ name: 'payment', id: item.id })}
                    right={<StatusBadge label={item.status} tone="success" />}
                    title={item.customerName}
                  />
                ))}
              </View>
            )}
          </CrmSection>

          <View style={styles.footerNote}>
            <Ionicons color={colors.goldSoft} name="cloud-done-outline" size={14} />
            <Text style={styles.footerText}>
              Read-only Sales · live from GameHub ERP. Figures refresh each time you open this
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
