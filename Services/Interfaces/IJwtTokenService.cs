using GameHub.Models.Entities;

namespace GameHub.Services.Interfaces
{
    public interface IJwtTokenService
    {
        /// <summary>False when no signing secret is configured; login must fail closed.</summary>
        bool IsConfigured { get; }

        JwtTokenResult? CreateAccessToken(User user, DateTime issuedAtUtc);
    }

    public sealed record JwtTokenResult(string AccessToken, DateTime ExpiresAtUtc);
}
