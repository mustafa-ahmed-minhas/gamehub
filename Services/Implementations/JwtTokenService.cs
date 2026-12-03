using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using GameHub.Helpers;
using GameHub.Models.Entities;
using GameHub.Services.Interfaces;
using Microsoft.IdentityModel.Tokens;

namespace GameHub.Services.Implementations
{
    /// <summary>
    /// Issues the HS256 bearer tokens consumed by the mobile API. Returns null when no
    /// signing secret is configured so callers can fail closed instead of minting
    /// unsigned tokens.
    /// </summary>
    public sealed class JwtTokenService : IJwtTokenService
    {
        private readonly JwtSettings _settings;
        private readonly SymmetricSecurityKey? _signingKey;

        public JwtTokenService(JwtSettings settings)
        {
            _settings = settings;
            _signingKey = _settings.TryCreateSigningKey(out var signingKey) ? signingKey : null;
        }

        public bool IsConfigured => _signingKey is not null;

        public JwtTokenResult? CreateAccessToken(User user, DateTime issuedAtUtc)
        {
            if (_signingKey is null)
            {
                return null;
            }

            var lifetimeMinutes = Math.Clamp(_settings.AccessTokenMinutes, 5, 1440);
            var expiresAtUtc = issuedAtUtc.AddMinutes(lifetimeMinutes);

            // Short JWT claim names keep the token compact. With MapInboundClaims
            // enabled, validation maps these back to the ClaimTypes the ERP uses.
            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
                new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new(JwtRegisteredClaimNames.UniqueName, user.FullName),
                new(JwtRegisteredClaimNames.Email, user.Email),
                new("role", user.Role.ToString()),
                new(JwtRegisteredClaimNames.GivenName, user.FirstName),
                new(JwtRegisteredClaimNames.FamilyName, user.LastName)
            };

            var token = new JwtSecurityToken(
                issuer: _settings.Issuer,
                audience: _settings.Audience,
                claims: claims,
                notBefore: issuedAtUtc,
                expires: expiresAtUtc,
                signingCredentials: new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256));

            return new JwtTokenResult(
                new JwtSecurityTokenHandler().WriteToken(token),
                expiresAtUtc);
        }
    }
}
