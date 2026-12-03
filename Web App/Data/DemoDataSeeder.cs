using GameHub.Helpers;
using GameHub.Models.Entities;
using GameHub.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Data
{
    /// <summary>
    /// Seeds the portable demo dataset that ships with the repository: arena master
    /// data, 20 CRM customers, 20 employees, a few job postings and one login per
    /// application role. Every section matches records by their natural key (codes,
    /// numbers, e-mail address), so the seeder is safe to run on every startup and
    /// never duplicates rows. The built-in administrator is created separately by
    /// <see cref="AdminAccountInitializer"/> and is never modified here.
    /// </summary>
    public static class DemoDataSeeder
    {
        public const string DefaultDemoPassword = "Demo@123";

        private const string DemoPasswordConfigurationKey = "Demo:SeedPassword";

        public static async Task SeedAsync(IServiceProvider services, IConfiguration configuration, ILogger logger)
        {
            var demoPassword = configuration[DemoPasswordConfigurationKey];
            if (string.IsNullOrWhiteSpace(demoPassword))
            {
                demoPassword = DefaultDemoPassword;
            }

            using var scope = services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var now = DateTime.UtcNow;

            var settings = await EnsureSettingsAsync(db, now);
            await EnsureUsersAsync(db, demoPassword, now);
            await EnsureSportsAsync(db, now);
            await EnsureFacilitiesAsync(db, now);
            await EnsureCourtsAsync(db, now);
            await EnsurePricingAsync(db, now);
            await EnsureSchedulesAsync(db, settings, now);
            await EnsureCustomersAsync(db, now);
            await EnsureEmployeesAsync(db, now);
            await EnsureJobPostingsAsync(db, now);

            logger.LogInformation(
                "Demo data ready: {Sports} sports, {Facilities} facilities, {Courts} courts, {Customers} customers, {Employees} employees, {Postings} job postings, {Users} users.",
                await db.Sports.CountAsync(),
                await db.Facilities.CountAsync(),
                await db.Courts.CountAsync(),
                await db.Customers.CountAsync(),
                await db.Employees.CountAsync(),
                await db.JobPostings.CountAsync(),
                await db.Users.CountAsync());
        }

        private static async Task<SystemSettings> EnsureSettingsAsync(ApplicationDbContext db, DateTime now)
        {
            var settings = await db.SystemSettings.FirstOrDefaultAsync();
            if (settings != null)
            {
                return settings;
            }

            settings = new SystemSettings
            {
                ArenaName = "GameHub Arena",
                Phone = "+92 300 1234567",
                Email = "info@gamehub.pk",
                Address = "Main Boulevard, Gulberg III, Lahore",
                OpeningTime = new TimeOnly(6, 0),
                ClosingTime = new TimeOnly(23, 59),
                SlotDurationMinutes = 60,
                BufferMinutes = 10,
                AdvanceBookingDays = 14,
                AllowWalkIn = true,
                AllowOnlineBooking = true,
                Currency = "PKR",
                CurrencySymbol = "Rs",
                TaxPercentage = 0,
                BookingPrefix = "BK",
                InvoicePrefix = "INV",
                ReceiptPrefix = "RCPT",
                LeadPrefix = "LEAD",
                OpportunityPrefix = "OPP",
                QuotationPrefix = "SQ",
                SalesOrderPrefix = "SO",
                DefaultQuotationValidityDays = 7,
                SessionTimeoutMinutes = 480,
                PasswordMinLength = 8,
                RequireStrongPassword = true,
                EnableCustomerBookingReminders = true,
                FirstReminderHoursBefore = 24,
                SecondReminderHoursBefore = 3,
                AllowCustomerCancellation = true,
                CancellationCutoffHours = 6,
                AllowCustomerRescheduling = true,
                RescheduleCutoffHours = 6,
                Version = "1.0.0",
                BuildDate = now
            };

            db.SystemSettings.Add(settings);
            await db.SaveChangesAsync();
            return settings;
        }

        private static async Task EnsureUsersAsync(ApplicationDbContext db, string demoPassword, DateTime now)
        {
            var demoUsers = new[]
            {
                new { Email = "manager@gamehub.com", First = "Faraz", Last = "Mehmood", Phone = "03001234561", Department = "Management", Designation = "Arena Manager", Role = UserRole.Manager },
                new { Email = "reception@gamehub.com", First = "Nimra", Last = "Khalid", Phone = "03001234562", Department = "Customer Service", Designation = "Front Desk Supervisor", Role = UserRole.Receptionist },
                new { Email = "finance@gamehub.com", First = "Hassan", Last = "Raza", Phone = "03001234563", Department = "Finance", Designation = "Finance Manager", Role = UserRole.Finance },
                new { Email = "sales@gamehub.com", First = "Areeba", Last = "Naveed", Phone = "03001234564", Department = "Sales", Designation = "Sales Manager", Role = UserRole.Sales },
                new { Email = "crm@gamehub.com", First = "Usman", Last = "Tariq", Phone = "03001234565", Department = "Customer Relations", Designation = "CRM Executive", Role = UserRole.CRM },
                new { Email = "hr@gamehub.com", First = "Mahwish", Last = "Sattar", Phone = "03001234566", Department = "Human Resources", Designation = "HR Manager", Role = UserRole.HR },
                new { Email = "operations@gamehub.com", First = "Kashif", Last = "Nadeem", Phone = "03001234567", Department = "Operations", Designation = "Operations Manager", Role = UserRole.Operations }
            };

            foreach (var demo in demoUsers)
            {
                if (demo.Email.Equals(AdminAccountInitializer.AdminEmail, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                if (await db.Users.AnyAsync(user => user.Email == demo.Email))
                {
                    continue;
                }

                var user = new User
                {
                    FirstName = demo.First,
                    LastName = demo.Last,
                    Email = demo.Email,
                    PhoneNumber = demo.Phone,
                    Department = demo.Department,
                    Designation = demo.Designation,
                    Role = demo.Role,
                    IsActive = true,
                    CreatedAt = now
                };
                user.PasswordHash = PasswordHelper.HashPassword(user, demoPassword);
                db.Users.Add(user);
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureSportsAsync(ApplicationDbContext db, DateTime now)
        {
            var sports = new[]
            {
                new Sport { Name = "Padel", Code = "PAD", Description = "Glass-wall padel courts for doubles play.", IconClass = "bi-dribbble", AccentColor = "#d6a950", DefaultDurationMinutes = 60, DisplayOrder = 1, IsActive = true, CreatedAt = now },
                new Sport { Name = "Badminton", Code = "BDM", Description = "Indoor wooden badminton courts.", IconClass = "bi-feather", AccentColor = "#2ba061", DefaultDurationMinutes = 60, DisplayOrder = 2, IsActive = true, CreatedAt = now },
                new Sport { Name = "Football", Code = "FTB", Description = "Floodlit futsal and small-sided football turf.", IconClass = "bi-trophy", AccentColor = "#4f7aa8", DefaultDurationMinutes = 60, DisplayOrder = 3, IsActive = true, CreatedAt = now },
                new Sport { Name = "Cricket", Code = "CRK", Description = "Outdoor cricket pitch with practice nets.", IconClass = "bi-bullseye", AccentColor = "#c95245", DefaultDurationMinutes = 60, DisplayOrder = 4, IsActive = true, CreatedAt = now }
            };

            foreach (var sport in sports)
            {
                if (!await db.Sports.AnyAsync(item => item.Code == sport.Code))
                {
                    db.Sports.Add(sport);
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureFacilitiesAsync(ApplicationDbContext db, DateTime now)
        {
            var facilities = new[]
            {
                new Facility { Name = "GameHub Indoor Arena", Code = "IND", Description = "Air-conditioned indoor courts for badminton and training sessions.", Type = FacilityType.Indoor, LocationLabel = "Main Building, Ground Floor", DisplayOrder = 1, IsActive = true, CreatedAt = now },
                new Facility { Name = "GameHub Outdoor Complex", Code = "OUT", Description = "Floodlit outdoor courts and turf for padel, football and cricket.", Type = FacilityType.Outdoor, LocationLabel = "East Grounds", DisplayOrder = 2, IsActive = true, CreatedAt = now }
            };

            foreach (var facility in facilities)
            {
                if (!await db.Facilities.AnyAsync(item => item.Code == facility.Code))
                {
                    db.Facilities.Add(facility);
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureCourtsAsync(ApplicationDbContext db, DateTime now)
        {
            var sports = await db.Sports.ToDictionaryAsync(item => item.Code);
            var facilities = await db.Facilities.ToDictionaryAsync(item => item.Code);

            var courts = new[]
            {
                new Court { Name = "Padel Court 01", Code = "PAD-01", SportId = sports["PAD"].Id, FacilityId = facilities["OUT"].Id, Status = CourtStatus.Available, Description = "Panoramic glass padel court with floodlights.", Capacity = 4, DisplayOrder = 1, IsActive = true, CreatedAt = now },
                new Court { Name = "Padel Court 02", Code = "PAD-02", SportId = sports["PAD"].Id, FacilityId = facilities["OUT"].Id, Status = CourtStatus.Available, Description = "Panoramic glass padel court with floodlights.", Capacity = 4, DisplayOrder = 2, IsActive = true, CreatedAt = now },
                new Court { Name = "Badminton Court 01", Code = "BDM-01", SportId = sports["BDM"].Id, FacilityId = facilities["IND"].Id, Status = CourtStatus.Available, Description = "Indoor wooden court with tournament-standard marking.", Capacity = 4, DisplayOrder = 3, IsActive = true, CreatedAt = now },
                new Court { Name = "Badminton Court 02", Code = "BDM-02", SportId = sports["BDM"].Id, FacilityId = facilities["IND"].Id, Status = CourtStatus.Available, Description = "Indoor wooden court with tournament-standard marking.", Capacity = 4, DisplayOrder = 4, IsActive = true, CreatedAt = now },
                new Court { Name = "Football Turf 01", Code = "FTB-01", SportId = sports["FTB"].Id, FacilityId = facilities["OUT"].Id, Status = CourtStatus.Available, Description = "FIFA-standard artificial turf for futsal and seven-a-side.", Capacity = 14, DisplayOrder = 5, IsActive = true, CreatedAt = now },
                new Court { Name = "Cricket Pitch 01", Code = "CRK-01", SportId = sports["CRK"].Id, FacilityId = facilities["OUT"].Id, Status = CourtStatus.Available, Description = "Outdoor turf pitch with side practice nets.", Capacity = 22, DisplayOrder = 6, IsActive = true, CreatedAt = now }
            };

            foreach (var court in courts)
            {
                if (!await db.Courts.AnyAsync(item => item.Code == court.Code))
                {
                    db.Courts.Add(court);
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsurePricingAsync(ApplicationDbContext db, DateTime now)
        {
            // PKR rates per sport: one-hour off-peak/peak and two-hour off-peak/peak.
            var rates = new Dictionary<string, (decimal HourlyOffPeak, decimal HourlyPeak, decimal TwoHourOffPeak, decimal TwoHourPeak)>
            {
                ["PAD"] = (3500m, 4500m, 6500m, 8500m),
                ["BDM"] = (1500m, 2000m, 2800m, 3800m),
                ["FTB"] = (4000m, 5500m, 7500m, 10500m),
                ["CRK"] = (5000m, 6500m, 9000m, 12000m)
            };

            var courts = await db.Courts.Include(court => court.Sport).ToListAsync();
            var opening = new TimeOnly(6, 0);
            var closing = new TimeOnly(23, 0);
            var peakStart = new TimeOnly(17, 0);

            foreach (var court in courts)
            {
                if (!rates.TryGetValue(court.Sport.Code, out var rate))
                {
                    continue;
                }

                var rules = new[]
                {
                    (Name: "Off-Peak 60 min", Start: opening, End: closing, Duration: 60, Price: rate.HourlyOffPeak, Peak: false),
                    (Name: "Peak 60 min", Start: peakStart, End: closing, Duration: 60, Price: rate.HourlyPeak, Peak: true),
                    (Name: "Off-Peak 120 min", Start: opening, End: closing, Duration: 120, Price: rate.TwoHourOffPeak, Peak: false),
                    (Name: "Peak 120 min", Start: peakStart, End: closing, Duration: 120, Price: rate.TwoHourPeak, Peak: true)
                };

                foreach (var rule in rules)
                {
                    var exists = await db.CourtPricings.AnyAsync(pricing =>
                        pricing.CourtId == court.Id &&
                        pricing.DayOfWeek == null &&
                        pricing.StartTime == rule.Start &&
                        pricing.EndTime == rule.End &&
                        pricing.DurationMinutes == rule.Duration);

                    if (exists)
                    {
                        continue;
                    }

                    db.CourtPricings.Add(new CourtPricing
                    {
                        CourtId = court.Id,
                        Name = rule.Name,
                        DayOfWeek = null,
                        StartTime = rule.Start,
                        EndTime = rule.End,
                        DurationMinutes = rule.Duration,
                        Price = rule.Price,
                        IsPeakRate = rule.Peak,
                        IsActive = true,
                        CreatedAt = now
                    });
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureSchedulesAsync(ApplicationDbContext db, SystemSettings settings, DateTime now)
        {
            var courts = await db.Courts.Select(court => court.Id).ToListAsync();
            var opening = settings.OpeningTime == default ? new TimeOnly(6, 0) : settings.OpeningTime;
            var closing = settings.ClosingTime == default ? new TimeOnly(23, 59) : settings.ClosingTime;
            var slot = settings.SlotDurationMinutes > 0 ? settings.SlotDurationMinutes : 60;
            var buffer = settings.BufferMinutes;

            foreach (var courtId in courts)
            {
                foreach (var day in Enum.GetValues<DayOfWeek>())
                {
                    var exists = await db.CourtSchedules.AnyAsync(schedule =>
                        schedule.CourtId == courtId && schedule.DayOfWeek == day && schedule.IsActive);

                    if (exists)
                    {
                        continue;
                    }

                    db.CourtSchedules.Add(new CourtSchedule
                    {
                        CourtId = courtId,
                        DayOfWeek = day,
                        OpeningTime = opening,
                        ClosingTime = closing,
                        IsClosed = false,
                        SlotDurationMinutes = slot,
                        BufferMinutes = buffer,
                        IsActive = true,
                        CreatedAt = now
                    });
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureCustomersAsync(ApplicationDbContext db, DateTime now)
        {
            var customers = new[]
            {
                new { First = "Bilal", Last = "Khan", Gender = Gender.Male, City = "Lahore", Type = CustomerType.Individual, Source = CustomerSource.Referral, Interests = "PAD", Organization = (string?)null, Occupation = "Software Engineer" },
                new { First = "Zainab", Last = "Malik", Gender = Gender.Female, City = "Islamabad", Type = CustomerType.Individual, Source = CustomerSource.Website, Interests = "BDM", Organization = (string?)null, Occupation = "University Lecturer" },
                new { First = "Usman", Last = "Sheikh", Gender = Gender.Male, City = "Karachi", Type = CustomerType.Corporate, Source = CustomerSource.Corporate, Interests = "FTB", Organization = (string?)"Sheikh Textiles", Occupation = "Director" },
                new { First = "Ayesha", Last = "Siddiqui", Gender = Gender.Female, City = "Lahore", Type = CustomerType.Individual, Source = CustomerSource.SocialMedia, Interests = "BDM,PAD", Organization = (string?)null, Occupation = "Marketing Manager" },
                new { First = "Faisal", Last = "Qureshi", Gender = Gender.Male, City = "Lahore", Type = CustomerType.VIP, Source = CustomerSource.Referral, Interests = "PAD,FTB", Organization = (string?)null, Occupation = "Business Owner" },
                new { First = "Hira", Last = "Baig", Gender = Gender.Female, City = "Rawalpindi", Type = CustomerType.Student, Source = CustomerSource.PhoneCall, Interests = "BDM", Organization = (string?)"Quaid-e-Azam University", Occupation = "Student" },
                new { First = "Danish", Last = "Iqbal", Gender = Gender.Male, City = "Faisalabad", Type = CustomerType.Individual, Source = CustomerSource.WalkIn, Interests = "FTB", Organization = (string?)null, Occupation = "Banker" },
                new { First = "Sana", Last = "Riaz", Gender = Gender.Female, City = "Lahore", Type = CustomerType.Family, Source = CustomerSource.Referral, Interests = "BDM,PAD", Organization = (string?)null, Occupation = "Homemaker" },
                new { First = "Tariq", Last = "Javed", Gender = Gender.Male, City = "Multan", Type = CustomerType.Individual, Source = CustomerSource.Website, Interests = "CRK", Organization = (string?)null, Occupation = "Civil Engineer" },
                new { First = "Mehwish", Last = "Aslam", Gender = Gender.Female, City = "Islamabad", Type = CustomerType.Individual, Source = CustomerSource.SocialMedia, Interests = "BDM", Organization = (string?)null, Occupation = "Graphic Designer" },
                new { First = "Kamran", Last = "Hussain", Gender = Gender.Male, City = "Karachi", Type = CustomerType.Corporate, Source = CustomerSource.Corporate, Interests = "FTB,CRK", Organization = (string?)"Hussain Logistics", Occupation = "Operations Head" },
                new { First = "Rabia", Last = "Nawaz", Gender = Gender.Female, City = "Lahore", Type = CustomerType.Student, Source = CustomerSource.WalkIn, Interests = "BDM", Organization = (string?)"Lahore College for Women", Occupation = "Student" },
                new { First = "Saad", Last = "Mirza", Gender = Gender.Male, City = "Lahore", Type = CustomerType.Individual, Source = CustomerSource.Referral, Interests = "PAD", Organization = (string?)null, Occupation = "Architect" },
                new { First = "Nimra", Last = "Shah", Gender = Gender.Female, City = "Islamabad", Type = CustomerType.Family, Source = CustomerSource.Website, Interests = "BDM,PAD", Organization = (string?)null, Occupation = "Doctor" },
                new { First = "Imran", Last = "Butt", Gender = Gender.Male, City = "Faisalabad", Type = CustomerType.Individual, Source = CustomerSource.WalkIn, Interests = "CRK", Organization = (string?)null, Occupation = "Shopkeeper" },
                new { First = "Areeba", Last = "Tariq", Gender = Gender.Female, City = "Lahore", Type = CustomerType.Student, Source = CustomerSource.SocialMedia, Interests = "BDM", Organization = (string?)"Punjab University", Occupation = "Student" },
                new { First = "Waleed", Last = "Chaudhry", Gender = Gender.Male, City = "Rawalpindi", Type = CustomerType.Individual, Source = CustomerSource.PhoneCall, Interests = "FTB", Organization = (string?)null, Occupation = "Teacher" },
                new { First = "Maryam", Last = "Zafar", Gender = Gender.Female, City = "Karachi", Type = CustomerType.Family, Source = CustomerSource.Referral, Interests = "BDM,PAD", Organization = (string?)null, Occupation = "Pharmacist" },
                new { First = "Hassan", Last = "Farooq", Gender = Gender.Male, City = "Peshawar", Type = CustomerType.Individual, Source = CustomerSource.Website, Interests = "CRK,FTB", Organization = (string?)null, Occupation = "Sales Executive" },
                new { First = "Iqra", Last = "Yousaf", Gender = Gender.Female, City = "Lahore", Type = CustomerType.VIP, Source = CustomerSource.Referral, Interests = "PAD,BDM", Organization = (string?)null, Occupation = "Entrepreneur" }
            };

            var today = DateOnly.FromDateTime(now);
            for (var index = 0; index < customers.Length; index++)
            {
                var code = $"CUS-{index + 1:000000}";
                if (await db.Customers.AnyAsync(customer => customer.CustomerCode == code))
                {
                    continue;
                }

                var item = customers[index];
                var isCorporate = item.Type == CustomerType.Corporate;
                var email = $"{item.First.ToLowerInvariant()}.{item.Last.ToLowerInvariant()}@example.com";

                db.Customers.Add(new Customer
                {
                    CustomerCode = code,
                    FirstName = item.First,
                    LastName = item.Last,
                    Gender = item.Gender,
                    DateOfBirth = today.AddYears(-(24 + index % 14)).AddDays(-(index * 37 % 300)),
                    PrimaryPhone = $"0301{2345600 + index}",
                    WhatsAppNumber = $"0301{2345600 + index}",
                    Email = email,
                    NationalIdNumber = $"35202{10000000 + index}",
                    AddressLine1 = $"House {index + 12}, Street {index % 9 + 1}",
                    City = item.City,
                    Country = "Pakistan",
                    CustomerType = item.Type,
                    CustomerSource = item.Source,
                    OrganizationName = item.Organization,
                    Occupation = item.Occupation,
                    PreferredSportCodes = item.Interests,
                    PreferredContactMethod = PreferredContactMethod.WhatsApp,
                    AllowCredit = isCorporate,
                    CreditLimit = isCorporate ? 150000m + index * 5000m : null,
                    LoyaltyPoints = index * 35,
                    ReceiveMarketingMessages = true,
                    ReceiveBookingReminders = true,
                    IsActive = true,
                    CreatedAt = now.AddDays(-(90 - index * 3))
                });
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureEmployeesAsync(ApplicationDbContext db, DateTime now)
        {
            var hrUserId = await db.Users
                .Where(user => user.Role == UserRole.HR && user.IsActive)
                .OrderBy(user => user.Id)
                .Select(user => (int?)user.Id)
                .FirstOrDefaultAsync();

            var employees = new[]
            {
                new { Number = "EMP-000001", First = "Imran", Last = "Shafiq", Gender = Gender.Male, Department = "Operations", Designation = "Facility Manager", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2019, 3, 11), Salary = 220000m, Manager = (string?)null },
                new { Number = "EMP-000002", First = "Farhan", Last = "Aziz", Gender = Gender.Male, Department = "Operations", Designation = "Grounds Supervisor", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2020, 7, 6), Salary = 95000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000003", First = "Nadeem", Last = "Akhtar", Gender = Gender.Male, Department = "Operations", Designation = "Maintenance Technician", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2021, 1, 18), Salary = 60000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000004", First = "Shazia", Last = "Rehman", Gender = Gender.Female, Department = "Customer Service", Designation = "Front Desk Supervisor", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2020, 2, 24), Salary = 85000m, Manager = (string?)null },
                new { Number = "EMP-000005", First = "Huma", Last = "Naz", Gender = Gender.Female, Department = "Customer Service", Designation = "Receptionist", Type = EmploymentType.FullTime, Status = EmploymentStatus.OnLeave, Joined = new DateOnly(2022, 5, 9), Salary = 55000m, Manager = (string?)"EMP-000004" },
                new { Number = "EMP-000006", First = "Sidra", Last = "Ayub", Gender = Gender.Female, Department = "Customer Service", Designation = "Booking Agent", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2023, 8, 14), Salary = 60000m, Manager = (string?)"EMP-000004" },
                new { Number = "EMP-000007", First = "Ali", Last = "Raza", Gender = Gender.Male, Department = "Sales", Designation = "Sales Manager", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2019, 11, 4), Salary = 180000m, Manager = (string?)null },
                new { Number = "EMP-000008", First = "Nida", Last = "Aslam", Gender = Gender.Female, Department = "Sales", Designation = "Sales Executive", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2022, 3, 21), Salary = 90000m, Manager = (string?)"EMP-000007" },
                new { Number = "EMP-000009", First = "Bilal", Last = "Anwar", Gender = Gender.Male, Department = "Sales", Designation = "Sales Executive", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2023, 6, 12), Salary = 85000m, Manager = (string?)"EMP-000007" },
                new { Number = "EMP-000010", First = "Faisal", Last = "Mehmood", Gender = Gender.Male, Department = "Finance", Designation = "Finance Manager", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2018, 9, 17), Salary = 200000m, Manager = (string?)null },
                new { Number = "EMP-000011", First = "Saima", Last = "Butt", Gender = Gender.Female, Department = "Finance", Designation = "Accounts Officer", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2021, 10, 5), Salary = 95000m, Manager = (string?)"EMP-000010" },
                new { Number = "EMP-000012", First = "Waqas", Last = "Cheema", Gender = Gender.Male, Department = "Finance", Designation = "Billing Clerk", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2023, 2, 27), Salary = 65000m, Manager = (string?)"EMP-000010" },
                new { Number = "EMP-000013", First = "Rabia", Last = "Sattar", Gender = Gender.Female, Department = "Human Resources", Designation = "HR Manager", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2019, 6, 3), Salary = 190000m, Manager = (string?)null },
                new { Number = "EMP-000014", First = "Komal", Last = "Javed", Gender = Gender.Female, Department = "Human Resources", Designation = "HR Officer", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2022, 11, 7), Salary = 85000m, Manager = (string?)"EMP-000013" },
                new { Number = "EMP-000015", First = "Zubair", Last = "Khan", Gender = Gender.Male, Department = "Information Technology", Designation = "IT Support Officer", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2021, 4, 19), Salary = 90000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000016", First = "Salman", Last = "Yousaf", Gender = Gender.Male, Department = "Marketing", Designation = "Marketing Coordinator", Type = EmploymentType.FullTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2022, 8, 1), Salary = 95000m, Manager = (string?)"EMP-000007" },
                new { Number = "EMP-000017", First = "Adnan", Last = "Rasheed", Gender = Gender.Male, Department = "Coaching", Designation = "Head Padel Coach", Type = EmploymentType.PartTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2020, 12, 7), Salary = 120000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000018", First = "Tehmina", Last = "Shah", Gender = Gender.Female, Department = "Coaching", Designation = "Badminton Coach", Type = EmploymentType.PartTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2021, 9, 13), Salary = 80000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000019", First = "Noman", Last = "Butt", Gender = Gender.Male, Department = "Coaching", Designation = "Futsal Coach", Type = EmploymentType.PartTime, Status = EmploymentStatus.Active, Joined = new DateOnly(2022, 1, 10), Salary = 75000m, Manager = (string?)"EMP-000001" },
                new { Number = "EMP-000020", First = "Junaid", Last = "Alam", Gender = Gender.Male, Department = "Security", Designation = "Security Supervisor", Type = EmploymentType.Contract, Status = EmploymentStatus.Active, Joined = new DateOnly(2020, 5, 25), Salary = 70000m, Manager = (string?)"EMP-000001" }
            };

            for (var index = 0; index < employees.Length; index++)
            {
                var item = employees[index];
                if (await db.Employees.AnyAsync(employee => employee.EmployeeNumber == item.Number))
                {
                    continue;
                }

                db.Employees.Add(new Employee
                {
                    EmployeeNumber = item.Number,
                    FirstName = item.First,
                    LastName = item.Last,
                    Email = $"{item.First.ToLowerInvariant()}.{item.Last.ToLowerInvariant()}@gamehub.pk",
                    PhoneNumber = $"0321{2345600 + index}",
                    NationalIdNumber = $"35201{10000000 + index}",
                    DateOfBirth = new DateOnly(1982 + index % 18, index % 12 + 1, index % 27 + 1),
                    Gender = item.Gender,
                    Department = item.Department,
                    Designation = item.Designation,
                    EmploymentType = item.Type,
                    EmploymentStatus = item.Status,
                    JoiningDate = item.Joined,
                    EmploymentAddress = "GameHub Arena, Main Boulevard, Gulberg III, Lahore",
                    EmergencyContactName = $"{item.Last} Family",
                    EmergencyContactNumber = $"0333{2345600 + index}",
                    BasicSalary = item.Salary,
                    IsActive = true,
                    CreatedAt = now,
                    CreatedByUserId = hrUserId
                });
            }

            await db.SaveChangesAsync();

            var employeeIds = await db.Employees.ToDictionaryAsync(employee => employee.EmployeeNumber, employee => employee.Id);
            foreach (var item in employees)
            {
                if (item.Manager == null || !employeeIds.TryGetValue(item.Number, out var employeeId) || !employeeIds.TryGetValue(item.Manager, out var managerId))
                {
                    continue;
                }

                var employee = await db.Employees.FirstAsync(record => record.Id == employeeId);
                if (employee.ReportingManagerId == null)
                {
                    employee.ReportingManagerId = managerId;
                }
            }

            await db.SaveChangesAsync();
        }

        private static async Task EnsureJobPostingsAsync(ApplicationDbContext db, DateTime now)
        {
            var hrUserId = await db.Users
                .Where(user => user.Role == UserRole.HR && user.IsActive)
                .OrderBy(user => user.Id)
                .Select(user => (int?)user.Id)
                .FirstOrDefaultAsync();
            var operationsUserId = await db.Users
                .Where(user => user.Role == UserRole.Operations && user.IsActive)
                .OrderBy(user => user.Id)
                .Select(user => (int?)user.Id)
                .FirstOrDefaultAsync();
            var financeUserId = await db.Users
                .Where(user => user.Role == UserRole.Finance && user.IsActive)
                .OrderBy(user => user.Id)
                .Select(user => (int?)user.Id)
                .FirstOrDefaultAsync();

            var deadline = DateOnly.FromDateTime(now);
            var postings = new[]
            {
                new
                {
                    Reference = "JOB-000001",
                    Title = "Facility Supervisor",
                    Department = "Operations",
                    Type = EmploymentType.FullTime,
                    Location = "GameHub Arena, Lahore",
                    Vacancies = 1,
                    MinimumSalary = 90000m,
                    MaximumSalary = 120000m,
                    Experience = "3+ years in sports facility operations",
                    Education = "Bachelor's degree",
                    Description = "Supervise daily operations of the indoor and outdoor courts, coordinate maintenance and ensure every booking starts on time.",
                    Responsibilities = "Open and close the facilities, inspect courts before peak hours, coordinate with maintenance and coaching staff, and maintain daily operational logs.",
                    Qualifications = "Bachelor's degree, 3+ years of facility or venue operations experience, strong scheduling and people-management skills.",
                    Benefits = "Provident fund, staff meals, annual performance bonus and complimentary court hours.",
                    HiringManagerUserId = operationsUserId,
                    Deadline = deadline.AddDays(30)
                },
                new
                {
                    Reference = "JOB-000002",
                    Title = "Badminton Coach",
                    Department = "Coaching",
                    Type = EmploymentType.PartTime,
                    Location = "GameHub Indoor Arena, Lahore",
                    Vacancies = 2,
                    MinimumSalary = 60000m,
                    MaximumSalary = 85000m,
                    Experience = "2+ years of coaching experience",
                    Education = "Intermediate with coaching certification",
                    Description = "Coach junior and adult badminton batches, run academy sessions and prepare players for club-level tournaments.",
                    Responsibilities = "Plan weekly training sessions, assess player progress, maintain attendance records and coordinate with the head coach.",
                    Qualifications = "Badminton coaching certification, experience with junior development programmes and strong communication skills.",
                    Benefits = "Flexible part-time schedule, paid tournament travel and free court access.",
                    HiringManagerUserId = operationsUserId,
                    Deadline = deadline.AddDays(21)
                },
                new
                {
                    Reference = "JOB-000003",
                    Title = "Accounts Officer",
                    Department = "Finance",
                    Type = EmploymentType.FullTime,
                    Location = "GameHub Head Office, Lahore",
                    Vacancies = 1,
                    MinimumSalary = 80000m,
                    MaximumSalary = 110000m,
                    Experience = "2+ years in accounts or bookkeeping",
                    Education = "B.Com or ACCA part-qualified",
                    Description = "Maintain daily receivables, reconcile booking payments and support the monthly financial close.",
                    Responsibilities = "Post customer receipts, follow up on outstanding balances, reconcile bank statements and prepare ageing reports.",
                    Qualifications = "B.Com or ACCA part-qualified, 2+ years of accounts experience, strong Excel skills and attention to detail.",
                    Benefits = "Health insurance, provident fund and study support for professional qualifications.",
                    HiringManagerUserId = financeUserId,
                    Deadline = deadline.AddDays(25)
                }
            };

            foreach (var posting in postings)
            {
                if (await db.JobPostings.AnyAsync(item => item.ReferenceNumber == posting.Reference))
                {
                    continue;
                }

                db.JobPostings.Add(new JobPosting
                {
                    ReferenceNumber = posting.Reference,
                    JobTitle = posting.Title,
                    Department = posting.Department,
                    EmploymentType = posting.Type,
                    WorkplaceType = WorkplaceType.OnSite,
                    JobLocation = posting.Location,
                    Vacancies = posting.Vacancies,
                    MinimumSalary = posting.MinimumSalary,
                    MaximumSalary = posting.MaximumSalary,
                    Currency = "PKR",
                    ExperienceRequired = posting.Experience,
                    MinimumEducation = posting.Education,
                    JobDescription = posting.Description,
                    KeyResponsibilities = posting.Responsibilities,
                    Qualifications = posting.Qualifications,
                    Benefits = posting.Benefits,
                    ApplicationDeadline = posting.Deadline,
                    Status = JobPostingStatus.Open,
                    HiringManagerUserId = posting.HiringManagerUserId,
                    IsActive = true,
                    CreatedAt = now,
                    CreatedByUserId = hrUserId
                });
            }

            await db.SaveChangesAsync();
        }
    }
}
