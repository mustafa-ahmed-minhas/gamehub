import { StyleSheet, Text, View } from 'react-native';
import type { StatusTone } from '../../components/StatusBadge';
import type { SalesLineItem } from '../../services/sales';
import { colors, fonts, spacing } from '../../theme';
import { CrmEmpty, formatMoneyFull } from '../crm/ui';

export * from '../crm/ui';

export function quotationStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Approved':
    case 'Confirmed':
    case 'Accepted By Customer':
    case 'Converted To Sales Order':
      return 'success';
    case 'Expired':
    case 'Rejected':
    case 'Cancelled':
      return 'danger';
    case 'Draft':
    case 'Revised Draft':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function salesOrderStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Confirmed':
    case 'In Progress':
    case 'Fulfilled':
    case 'Ready For Invoice':
    case 'Closed':
      return 'success';
    case 'Rejected':
    case 'Cancelled':
      return 'danger';
    case 'Draft':
    case 'Revised Draft':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function invoiceStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Paid':
      return 'success';
    case 'Overdue':
    case 'Rejected':
    case 'Void':
    case 'Cancelled':
      return 'danger';
    case 'Draft':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function paymentStatusTone(status: string): StatusTone {
  return status === 'Refunded' ? 'warning' : 'success';
}

export function SalesLineItems({
  items,
  currencySymbol,
}: {
  items: readonly SalesLineItem[];
  currencySymbol: string;
}) {
  if (items.length === 0) {
    return <CrmEmpty>No line items were recorded for this document.</CrmEmpty>;
  }

  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={`${item.lineNumber}-${item.description}`} style={[styles.row, index > 0 && styles.divider]}>
          <View style={styles.rowText}>
            <Text style={styles.description}>{item.description}</Text>
            <Text style={styles.meta}>
              {item.itemType} · {item.quantity} {item.unitOfMeasure} ×{' '}
              {formatMoneyFull(currencySymbol, item.unitPrice)}
            </Text>
            {item.discountPercentage > 0 || item.taxPercentage > 0 ? (
              <Text style={styles.meta}>
                {item.discountPercentage > 0 ? `Discount ${item.discountPercentage}%` : ''}
                {item.discountPercentage > 0 && item.taxPercentage > 0 ? ' · ' : ''}
                {item.taxPercentage > 0 ? `Tax ${item.taxPercentage}%` : ''}
              </Text>
            ) : null}
            {item.serviceDate ? (
              <Text style={styles.meta}>
                {item.serviceDate}
                {item.startTime ? ` · ${item.startTime}${item.endTime ? `–${item.endTime}` : ''}` : ''}
              </Text>
            ) : null}
          </View>
          <Text style={styles.amount}>{formatMoneyFull(currencySymbol, item.lineTotal)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 10,
  },
  divider: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  description: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 17,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 15,
  },
  amount: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 17,
  },
});
