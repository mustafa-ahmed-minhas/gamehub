using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace GameHub.Helpers
{
    /// <summary>
    /// JWT configuration for the mobile API. Non-secret values live in appsettings;
    /// the signing secret must be supplied through configuration (environment
    /// variable <c>Jwt__Secret</c> or the git-ignored appsettings.*.Local.json).
    /// </summary>
    public sealed class JwtSettings
    {
        public const string SectionName = "Jwt";

        // HS256 requires at least a 256-bit key.
        private const int MinimumSecretBytes = 32;

        public string Issuer { get; set; } = "GameHub";

        public string Audience { get; set; } = "GameHub.Mobile";

        public int AccessTokenMinutes { get; set; } = 60;

        public string? Secret { get; set; }

        public bool TryCreateSigningKey(out SymmetricSecurityKey signingKey)
        {
            signingKey = null!;

            if (string.IsNullOrWhiteSpace(Secret))
            {
                return false;
            }

            var secretBytes = Encoding.UTF8.GetBytes(Secret);
            if (secretBytes.Length < MinimumSecretBytes)
            {
                return false;
            }

            signingKey = new SymmetricSecurityKey(secretBytes);
            return true;
        }
    }
}
