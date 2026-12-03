import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmCustomer } from '../../services/crm';
import type { CrmDetailProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmInfoRow,
  CrmLoading,
  CrmMetricGrid,
  CrmNavRow,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  bookingStatusTone,
  formatDateOnly,
  formatDateTime,
  formatMoneyFull,
  membershipTone,
  opportunityStageTone,
  timeAgo,
  useCrmData,
} from './ui';

export function CustomerDetailScreen({ id, navigate, back, backLabel }: CrmDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchCrmCustomer(id),
    [id],
    'That customer could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Customer" onBack={back} title="Customer" />
        <CrmLoading label="Loading customer profile…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="CRM · Customer" onBack={back} title="Customer" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const customer = state.data;
  const addressLines = [customer.addressLine1, customer.addressLine2]
    .filter((line): line is string => Boolean(line))
    .join(', ');
  const region = [customer.city, customer.stateProvince, customer.postalCode]
    .filter((line): line is string => Boolean(line))
    .join(', ');
  const address = [addressLines, region, customer.country]
    .filter((line): line is string => Boolean(line))
    .join('\n');
  const hasInternal = customer.blacklistReason !== null || customer.internalNotes !== null;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={`${customer.customerType} · ${customer.customerSource}${customer.city ? ` · ${customer.city}` : ''}`}
        eyebrow={customer.customerCode}
        initials={customer.initials}
        meta={
          <>
            <StatusBadge
              label={customer.membershipStatus}
              tone={membershipTone(customer.membershipStatus)}
            />
            <StatusBadge
              label={customer.isActive ? 'Active' : 'Inactive'}
              tone={customer.isActive ? 'neutral' : 'danger'}
            />
            {customer.isBlacklisted ? <StatusBadge label="Blacklisted" tone="danger" /> : null}
            {customer.hasOnlineAccount ? <StatusBadge label="Online account" tone="success" /> : null}
          </>
        }
        onBack={back}
        title={customer.fullName}
      />

      <CrmSection caption="Bookings, leads and deals linked to this profile" title="Relationship">
        <CrmMetricGrid
          items={[
            { label: 'Total bookings', value: `${customer.metrics.totalBookings}` },
            { label: 'Completed', value: `${customer.metrics.completedBookings}` },
            { label: 'Cancelled', value: `${customer.metrics.cancelledBookings}` },
            { label: 'Open leads', value: `${customer.metrics.openLeads}` },
            { label: 'Opportunities', value: `${customer.metrics.opportunities}` },
            {
              label: 'Pipeline value',
              value: formatMoneyFull(customer.currencySymbol, customer.metrics.pipelineValue),
            },
            {
              label: 'Total spent',
              value: formatMoneyFull(customer.currencySymbol, customer.metrics.totalSpent),
            },
          ]}
        />
      </CrmSection>

      <CrmSection caption="Phone, email and address on file" title="Contact Information">
        <CrmInfoRow first label="Primary phone" value={customer.primaryPhone} />
        <CrmInfoRow label="Secondary phone" value={customer.secondaryPhone} />
        <CrmInfoRow label="WhatsApp" value={customer.whatsAppNumber} />
        <CrmInfoRow label="Email" value={customer.email} />
        <CrmInfoRow label="Address" value={address} />
        <CrmInfoRow label="Date of birth" value={formatDateOnly(customer.dateOfBirth) || null} />
        <CrmInfoRow label="Gender" value={customer.gender} />
      </CrmSection>

      <CrmSection caption="Profile and communication preferences" title="Profile">
        <CrmInfoRow first label="Organisation" value={customer.organizationName} />
        <CrmInfoRow label="Occupation" value={customer.occupation} />
        <CrmInfoRow label="Preferred contact" value={customer.preferredContactMethod} />
        <CrmInfoRow label="Tags" value={customer.customerTags} />
        <CrmInfoRow label="Customer since" value={formatDateTime(customer.createdAtUtc)} />
        <CrmInfoRow
          label="Last visit"
          value={customer.lastVisitAtUtc ? formatDateTime(customer.lastVisitAtUtc) : null}
        />
      </CrmSection>

      <CrmSection caption="Membership and account balances" title="Membership">
        <CrmInfoRow first label="Status" value={customer.membershipStatus} />
        <CrmInfoRow label="Membership number" value={customer.membershipNumber} />
        <CrmInfoRow
          label="Start date"
          value={formatDateOnly(customer.membershipStartDate) || null}
        />
        <CrmInfoRow
          label="Expiry date"
          value={formatDateOnly(customer.membershipExpiryDate) || null}
        />
        <CrmInfoRow label="Loyalty points" value={`${customer.loyaltyPoints}`} />
        <CrmInfoRow
          label="Outstanding balance"
          value={formatMoneyFull(customer.currencySymbol, customer.outstandingBalance)}
        />
        <CrmInfoRow
          label="Credit limit"
          value={
            customer.creditLimit === null
              ? null
              : formatMoneyFull(customer.currencySymbol, customer.creditLimit)
          }
        />
      </CrmSection>

      {hasInternal ? (
        <CrmSection caption="Staff-only context" title="Internal Notes">
          <CrmNote label="Blacklist reason" text={customer.blacklistReason} />
          <CrmNote label="Internal notes" text={customer.internalNotes} />
        </CrmSection>
      ) : null}

      <CrmSection caption="Most recent bookings at your venue" title="Booking History">
        {customer.recentBookings.length === 0 ? (
          <CrmEmpty>This customer has no bookings on record yet.</CrmEmpty>
        ) : (
          customer.recentBookings.map((booking, index) => (
            <CrmNavRow
              key={`${booking.bookingNumber}-${index}`}
              detail={`${formatDateOnly(booking.bookingDate)} · ${booking.startTime}–${booking.endTime} · ${booking.courtName}`}
              extra={`${booking.sportName} · Total ${formatMoneyFull(customer.currencySymbol, booking.totalAmount)}${
                booking.balanceAmount > 0
                  ? ` · Balance ${formatMoneyFull(customer.currencySymbol, booking.balanceAmount)}`
                  : ''
              }`}
              icon="calendar-outline"
              last={index === customer.recentBookings.length - 1}
              right={<StatusBadge label={booking.status} tone={bookingStatusTone(booking.status)} />}
              title={booking.bookingNumber}
            />
          ))
        )}
      </CrmSection>

      <CrmSection caption="Deals linked to this customer" title="Opportunities">
        {customer.opportunities.length === 0 ? (
          <CrmEmpty>No opportunities are linked to this customer.</CrmEmpty>
        ) : (
          customer.opportunities.map((opportunity, index) => (
            <CrmNavRow
              key={opportunity.id}
              detail={`${opportunity.opportunityNumber} · ${formatMoneyFull(customer.currencySymbol, opportunity.expectedValue)} · closes ${formatDateOnly(opportunity.expectedCloseDate)}`}
              icon="briefcase-outline"
              last={index === customer.opportunities.length - 1}
              onPress={() => navigate({ name: 'opportunity', id: opportunity.id })}
              right={
                <StatusBadge
                  label={opportunity.stage}
                  tone={opportunityStageTone(opportunity.stage, opportunity.isOverdue)}
                />
              }
              title={opportunity.name}
            />
          ))
        )}
      </CrmSection>

      <CrmSection caption="Leads captured for this customer" title="Leads">
        {customer.leads.length === 0 ? (
          <CrmEmpty>No leads are linked to this customer.</CrmEmpty>
        ) : (
          customer.leads.map((lead, index) => (
            <CrmNavRow
              key={lead.id}
              detail={`${lead.leadNumber} · ${lead.source} · ${timeAgo(lead.createdAtUtc)}`}
              icon="person-add-outline"
              last={index === customer.leads.length - 1}
              onPress={() => navigate({ name: 'lead', id: lead.id })}
              right={<StatusBadge label={lead.status} tone="neutral" />}
              title={lead.customerName}
            />
          ))
        )}
      </CrmSection>
    </CrmScroll>
  );
}
