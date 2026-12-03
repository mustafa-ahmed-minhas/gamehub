using System.Security.Claims;
using GameHub.Data;
using GameHub.Helpers;
using GameHub.Hubs;
using GameHub.Services.Implementations;
using GameHub.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Machine-specific settings (for example a local SQL Server instance) belong in
// appsettings.{Environment}.Local.json, which is git-ignored. Environment variables
// are added again afterwards so they keep precedence over the local file.
builder.Configuration
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.Local.json", optional: true, reloadOnChange: false)
    .AddEnvironmentVariables()
    .AddCommandLine(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

var jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>() ?? new JwtSettings();
builder.Services.AddSingleton(jwtSettings);

var authenticationBuilder = builder.Services
    .AddAuthentication(AuthConstants.Scheme)
    .AddCookie(AuthConstants.Scheme, options =>
    {
        options.Cookie.Name = "GameHub.Admin.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = true;
        options.LoginPath = "/Auth/Login";
        options.LogoutPath = "/Auth/Logout";
        options.AccessDeniedPath = "/Error/AccessDenied";
    })
    .AddCookie(AuthConstants.CustomerScheme, options =>
    {
        options.Cookie.Name = "GameHub.Customer.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromHours(4);
        options.SlidingExpiration = true;
        options.LoginPath = "/Account/Login";
        options.LogoutPath = "/Account/Logout";
        options.AccessDeniedPath = "/Error/NotFound";
    });

// The mobile API uses bearer tokens; the MVC app keeps using the cookie scheme
// above as its default. Without a configured secret the scheme is not registered
// and the mobile login endpoint fails closed.
if (jwtSettings.TryCreateSigningKey(out var jwtSigningKey))
{
    authenticationBuilder.AddJwtBearer(options =>
    {
        options.MapInboundClaims = true;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = jwtSigningKey,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role
        };

        // Keep mobile API failures JSON. Without an explicit body the status-code
        // pages middleware would re-execute these as an HTML error page.
        options.Events = new JwtBearerEvents
        {
            OnChallenge = async context =>
            {
                context.HandleResponse();
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                await context.Response.WriteAsJsonAsync(new
                {
                    success = false,
                    message = "Your session is no longer valid. Please sign in again.",
                    data = (object?)null,
                    errors = (object?)null
                });
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(new
                {
                    success = false,
                    message = "This account is not allowed to use the mobile app.",
                    data = (object?)null,
                    errors = (object?)null
                });
            }
        };
    });
}

builder.Services.AddAuthorization();
builder.Services.AddSignalR();
builder.Services.AddScoped<IWebsiteInquiryNotifier, WebsiteInquiryNotifier>();
builder.Services.AddScoped<IBookingApprovalNotifier, BookingApprovalNotifier>();
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.Cookie.Name = ".GameHub.Customer.Session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.Cookie.IsEssential = true;
    options.IdleTimeout = TimeSpan.FromMinutes(15);
});
builder.Services.AddControllersWithViews(options =>
{
    // Run root-model validation (IValidatableObject cross-field rules) even when a
    // child property already failed. With the MVC default (false), cross-field errors
    // such as "Maximum salary must be >= minimum" or "Deadline must be in the future"
    // are silently skipped whenever the form contains any other validation error.
    options.ValidateComplexTypesIfChildValidationFails = true;
});
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<ICustomerCodeService, CustomerCodeService>();
builder.Services.AddScoped<IMembershipNumberService, MembershipNumberService>();
builder.Services.AddScoped<IBookingNumberService, BookingNumberService>();
builder.Services.AddScoped<IPaymentGateway, DemoPaymentGateway>();
builder.Services.AddScoped<IBookingValidationService, BookingValidationService>();
builder.Services.AddScoped<ICustomerMembershipService, CustomerMembershipService>();
builder.Services.AddScoped<IMembershipOperationService, MembershipOperationService>();
builder.Services.AddScoped<IBookingLifecycleService, BookingLifecycleService>();
builder.Services.AddScoped<IInvoiceService, InvoiceService>();
builder.Services.AddScoped<IRefundService, RefundService>();
builder.Services.AddScoped<IJobPostingNumberService, JobPostingNumberService>();
builder.Services.AddScoped<IJobApplicationNumberService, JobApplicationNumberService>();
builder.Services.AddScoped<IJobApplicationFileService, JobApplicationFileService>();
builder.Services.AddScoped<IJobApplicationDuplicateService, JobApplicationDuplicateService>();
builder.Services.AddScoped<IEmployeeNumberService, EmployeeNumberService>();
builder.Services.AddScoped<IOfferNumberService, OfferNumberService>();
builder.Services.AddScoped<ISimplePdfGenerator, SimplePdfGenerator>();
builder.Services.AddScoped<IPerformanceNumberService, PerformanceNumberService>();
builder.Services.AddScoped<ITerminationNumberService, TerminationNumberService>();

var app = builder.Build();

// Log the resolved target (never credentials) so it is unambiguous which SQL Server
// instance and database this process is using. Every machine has its own database
// unless they share a server; a reset only affects the printed target.
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var connection = dbContext.Database.GetDbConnection();
    app.Logger.LogInformation(
        "GameHub database target: server '{DataSource}', database '{Database}'.",
        connection.DataSource,
        connection.Database);
}

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseStatusCodePagesWithReExecute("/Error/NotFound");
app.UseHttpsRedirection();
app.UseStaticFiles();

app.UseRouting();

app.UseSession();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.MapHub<CrmNotificationsHub>(CrmNotificationsHub.Route);

// A fresh clone must reach a working demo state on any SQL Server instance:
// apply pending migrations, ensure the built-in Administrator exists, then seed
// the idempotent demo dataset (arena setup, customers, employees, job postings
// and one account per role). The seeder never duplicates records and never
// modifies the built-in Administrator.
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await dbContext.Database.MigrateAsync();
}

await AdminAccountInitializer.EnsureAdminAccountAsync(app.Services);
await DemoDataSeeder.SeedAsync(app.Services, app.Configuration, app.Logger);

app.Run();
