/*
    GameHub - transactional data reset

    Removes CRM, Sales, Operations and HR transactional records, then reseeds the
    identity columns of the cleared tables. Master data (sports, facilities, courts,
    pricing, schedules, membership plans), system settings and administration data
    (users/roles) are preserved.

    The script is idempotent and must be run against the database the application
    actually connects to. A reset on one SQL Server instance does not affect any
    other instance (for example LocalDB on another machine).

    Usage (stop the application first, and take a backup):

        sqlcmd -S "<server>" -d "<database>" -E -C -b -i scripts/reset-transactional-data.sql

    Example:

        sqlcmd -S "(localdb)\MSSQLLocalDB" -d GameHubFYPDb -E -C -b -i scripts/reset-transactional-data.sql
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

PRINT 'GameHub reset target: ' + @@SERVERNAME + ' / ' + DB_NAME();

IF OBJECT_ID(N'dbo.Bookings', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Customers', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Users', N'U') IS NULL
   OR OBJECT_ID(N'dbo.Courts', N'U') IS NULL
BEGIN
    THROW 50000, 'This database does not look like a GameHub database (expected Bookings, Customers, Users and Courts tables). Aborting without changes.', 1;
END;

BEGIN TRANSACTION;

/* Sales document workflow (approvals/revisions/activity) */
DELETE FROM dbo.DocumentEditHistories;
DELETE FROM dbo.DocumentRevisions;
DELETE FROM dbo.DocumentActivities;
DELETE FROM dbo.DocumentApprovals;

/* Refunds and payment allocations */
DELETE FROM dbo.PaymentAllocations;
DELETE FROM dbo.PaymentRefunds;

/* Booking-related children */
DELETE FROM dbo.PaymentReceipts;
DELETE FROM dbo.BookingInvoices;
DELETE FROM dbo.BookingReminders;
DELETE FROM dbo.CustomerNotifications;
DELETE FROM dbo.CustomerBookingRequests;
DELETE FROM dbo.MembershipInvoices;

/* Bookings and payment transaction shells */
DELETE FROM dbo.Bookings;
DELETE FROM dbo.BookingGroups;
DELETE FROM dbo.PaymentTransactions;

/* Sales payments and documents */
DELETE FROM dbo.Payments;
DELETE FROM dbo.SalesInvoiceItems;
DELETE FROM dbo.SalesInvoices;
DELETE FROM dbo.SalesOrderItems;
DELETE FROM dbo.SalesOrders;
DELETE FROM dbo.SalesQuotationItems;
DELETE FROM dbo.SalesQuotations;

/* CRM pipeline */
DELETE FROM dbo.OpportunityActivities;
DELETE FROM dbo.Opportunities;
DELETE FROM dbo.LeadActivities;
DELETE FROM dbo.Leads;

/* Membership subscriptions */
UPDATE dbo.CustomerMemberships SET SupersededByMembershipId = NULL;
DELETE FROM dbo.CustomerMemberships;

/* Customers */
DELETE FROM dbo.Customers;

/* HR */
DELETE FROM dbo.ImprovementPlans;
DELETE FROM dbo.PerformanceMeetings;
DELETE FROM dbo.PerformanceWarnings;
DELETE FROM dbo.PerformanceCases;
DELETE FROM dbo.TerminationDocuments;
DELETE FROM dbo.ClearanceItems;
DELETE FROM dbo.TerminationStatusHistories;
DELETE FROM dbo.TerminationRequests;
DELETE FROM dbo.JobOfferDocuments;
DELETE FROM dbo.JobOffers;
DELETE FROM dbo.Interviews;
DELETE FROM dbo.JobApplicationDocuments;
DELETE FROM dbo.JobApplications;
DELETE FROM dbo.JobPostingScreeningQuestions;
DELETE FROM dbo.JobPostingSkills;
DELETE FROM dbo.JobPostings;
UPDATE dbo.Employees SET ReportingManagerId = NULL;
DELETE FROM dbo.Employees;

COMMIT TRANSACTION;

/* Reset identity seeds on every cleared table. For an empty table, the next row gets Id 1. */
DECLARE @cleared TABLE (TableName sysname PRIMARY KEY);
INSERT INTO @cleared (TableName) VALUES
('BookingGroups'),('BookingInvoices'),('BookingReminders'),('Bookings'),
('ClearanceItems'),('CustomerBookingRequests'),('CustomerMemberships'),('CustomerNotifications'),
('Customers'),('DocumentActivities'),('DocumentApprovals'),('DocumentEditHistories'),
('DocumentRevisions'),('Employees'),('ImprovementPlans'),('Interviews'),
('JobApplicationDocuments'),('JobApplications'),('JobOfferDocuments'),('JobOffers'),
('JobPostings'),('JobPostingScreeningQuestions'),('JobPostingSkills'),('LeadActivities'),
('Leads'),('MembershipInvoices'),('Opportunities'),('OpportunityActivities'),
('PaymentAllocations'),('PaymentReceipts'),('PaymentRefunds'),('Payments'),
('PaymentTransactions'),('PerformanceCases'),('PerformanceMeetings'),('PerformanceWarnings'),
('SalesInvoiceItems'),('SalesInvoices'),('SalesOrderItems'),('SalesOrders'),
('SalesQuotationItems'),('SalesQuotations'),('TerminationDocuments'),('TerminationRequests'),
('TerminationStatusHistories');

DECLARE @table sysname, @sql nvarchar(400);
DECLARE seed_cursor CURSOR LOCAL FAST_FORWARD FOR SELECT TableName FROM @cleared ORDER BY TableName;
OPEN seed_cursor;
FETCH NEXT FROM seed_cursor INTO @table;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @sql = N'DBCC CHECKIDENT(''' + @table + N''', RESEED, 0) WITH NO_INFOMSGS;';
    EXEC sp_executesql @sql;
    FETCH NEXT FROM seed_cursor INTO @table;
END
CLOSE seed_cursor;
DEALLOCATE seed_cursor;

/* Post-reset verification: transactional tables must be empty, master/admin data intact. */
SELECT 'Bookings' AS CheckName, COUNT(*) AS [Rows] FROM dbo.Bookings
UNION ALL SELECT 'BookingGroups', COUNT(*) FROM dbo.BookingGroups
UNION ALL SELECT 'Customers', COUNT(*) FROM dbo.Customers
UNION ALL SELECT 'Leads', COUNT(*) FROM dbo.Leads
UNION ALL SELECT 'Opportunities', COUNT(*) FROM dbo.Opportunities
UNION ALL SELECT 'SalesQuotations', COUNT(*) FROM dbo.SalesQuotations
UNION ALL SELECT 'SalesOrders', COUNT(*) FROM dbo.SalesOrders
UNION ALL SELECT 'SalesInvoices', COUNT(*) FROM dbo.SalesInvoices
UNION ALL SELECT 'Payments', COUNT(*) FROM dbo.Payments
UNION ALL SELECT 'PaymentRefunds', COUNT(*) FROM dbo.PaymentRefunds
UNION ALL SELECT 'Employees', COUNT(*) FROM dbo.Employees
UNION ALL SELECT 'JobPostings', COUNT(*) FROM dbo.JobPostings
UNION ALL SELECT '-- preserved: Users', COUNT(*) FROM dbo.Users
UNION ALL SELECT '-- preserved: Sports', COUNT(*) FROM dbo.Sports
UNION ALL SELECT '-- preserved: Facilities', COUNT(*) FROM dbo.Facilities
UNION ALL SELECT '-- preserved: Courts', COUNT(*) FROM dbo.Courts
UNION ALL SELECT '-- preserved: CourtPricings', COUNT(*) FROM dbo.CourtPricings
UNION ALL SELECT '-- preserved: CourtSchedules', COUNT(*) FROM dbo.CourtSchedules
UNION ALL SELECT '-- preserved: MembershipPlans', COUNT(*) FROM dbo.MembershipPlans
UNION ALL SELECT '-- preserved: SystemSettings', COUNT(*) FROM dbo.SystemSettings;

PRINT 'GameHub transactional data reset complete.';
