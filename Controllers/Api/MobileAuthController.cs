using GameHub.Data;
using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using GameHub.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Anonymous mobile sign-in endpoint. Validates credentials against the ERP user
    /// table, requires an active administrator, and issues the bearer token accepted by
    /// the other api/mobile controllers. All outcomes use the JSON response envelope.
    /// </summary>
    [AllowAnonymous]
    [Route("api/mobile/auth")]
    [Produces("application/json")]
    public sealed class MobileAuthController : ControllerBase
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly IJwtTokenService _tokenService;
        private readonly ILogger<MobileAuthController> _logger;

        public MobileAuthController(
            ApplicationDbContext dbContext,
            IJwtTokenService tokenService,
            ILogger<MobileAuthController> logger)
        {
            _dbContext = dbContext;
            _tokenService = tokenService;
            _logger = logger;
        }

        /// <summary>Issues a bearer token for an active administrator.</summary>
        [HttpPost("login")]
        public async Task<IActionResult> Login(
            [FromBody] MobileLoginRequest? request,
            CancellationToken cancellationToken)
        {
            if (request is null)
            {
                return BadRequest(MobileApiResponse<MobileLoginResponse>.Fail(
                    "A request body with email and password is required."));
            }

            if (!ModelState.IsValid)
            {
                return BadRequest(MobileApiResponse<MobileLoginResponse>.Fail(
                    "Please check the details you entered.",
                    CollectValidationErrors()));
            }

            var email = request.Email.Trim().ToLowerInvariant();

            try
            {
                var user = await _dbContext.Users
                    .FirstOrDefaultAsync(item => item.Email.ToLower() == email, cancellationToken);

                if (user is null || !PasswordHelper.VerifyPassword(user, user.PasswordHash, request.Password))
                {
                    _logger.LogWarning("Mobile login rejected for {Email}: invalid credentials.", email);
                    return Unauthorized(MobileApiResponse<MobileLoginResponse>.Fail(
                        "Invalid email or password."));
                }

                if (!user.IsActive)
                {
                    _logger.LogWarning("Mobile login rejected for user {UserId}: account is inactive.", user.Id);
                    return StatusCode(StatusCodes.Status403Forbidden,
                        MobileApiResponse<MobileLoginResponse>.Fail(
                            "Your account is inactive. Please contact the administrator."));
                }

                if (user.Role != UserRole.Admin)
                {
                    _logger.LogWarning(
                        "Mobile login rejected for user {UserId}: role {Role} is not permitted.",
                        user.Id,
                        user.Role);
                    return StatusCode(StatusCodes.Status403Forbidden,
                        MobileApiResponse<MobileLoginResponse>.Fail(
                            "Only administrators can sign in to the mobile app."));
                }

                var issuedAtUtc = DateTime.UtcNow;
                var token = _tokenService.CreateAccessToken(user, issuedAtUtc);
                if (token is null)
                {
                    // Fail closed: never issue an unsigned or shared-secret token.
                    _logger.LogError(
                        "Mobile login failed for user {UserId}: JWT signing secret is not configured.",
                        user.Id);
                    return StatusCode(StatusCodes.Status503ServiceUnavailable,
                        MobileApiResponse<MobileLoginResponse>.Fail(
                            "Mobile sign-in is temporarily unavailable. Please contact the administrator."));
                }

                user.LastLoginAt = issuedAtUtc;
                await _dbContext.SaveChangesAsync(cancellationToken);

                _logger.LogInformation("Mobile login succeeded for user {UserId}.", user.Id);

                return Ok(MobileApiResponse<MobileLoginResponse>.Ok(
                    "Signed in successfully.",
                    new MobileLoginResponse
                    {
                        AccessToken = token.AccessToken,
                        ExpiresAtUtc = token.ExpiresAtUtc,
                        ExpiresInSeconds = (int)(token.ExpiresAtUtc - issuedAtUtc).TotalSeconds,
                        User = new MobileUserDto
                        {
                            Id = user.Id,
                            FirstName = user.FirstName,
                            LastName = user.LastName,
                            FullName = user.FullName,
                            Email = user.Email,
                            Role = user.Role.ToString()
                        }
                    }));
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Unexpected error while processing mobile login for {Email}.", email);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<MobileLoginResponse>.Fail(
                        "Something went wrong. Please try again later."));
            }
        }

        // Shapes ModelState errors into the envelope's Errors dictionary; body-level
        // errors (no property name) are reported under the "request" key.
        private IReadOnlyDictionary<string, string[]> CollectValidationErrors()
        {
            return ModelState
                .Where(entry => entry.Value?.Errors.Count > 0)
                .ToDictionary(
                    entry => entry.Key.Length == 0 ? "request" : entry.Key.ToLowerInvariant(),
                    entry => entry.Value!.Errors
                        .Select(error => string.IsNullOrWhiteSpace(error.ErrorMessage)
                            ? "Invalid value."
                            : error.ErrorMessage)
                        .ToArray());
        }
    }
}
