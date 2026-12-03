using System.ComponentModel.DataAnnotations;

namespace GameHub.Models.Api
{
    // Request/response shapes for api/mobile/auth: the sign-in payload, the issued
    // bearer token with its user profile, and the envelope every mobile endpoint returns.
    public sealed class MobileLoginRequest
    {
        [Required(ErrorMessage = "Email is required.")]
        [EmailAddress(ErrorMessage = "Enter a valid email address.")]
        [MaxLength(150, ErrorMessage = "Email is too long.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password is required.")]
        [MaxLength(256, ErrorMessage = "Password is too long.")]
        public string Password { get; set; } = string.Empty;
    }

    public sealed class MobileUserDto
    {
        public int Id { get; init; }

        public string FirstName { get; init; } = string.Empty;

        public string LastName { get; init; } = string.Empty;

        public string FullName { get; init; } = string.Empty;

        public string Email { get; init; } = string.Empty;

        public string Role { get; init; } = string.Empty;
    }

    public sealed class MobileLoginResponse
    {
        public string AccessToken { get; init; } = string.Empty;

        public string TokenType { get; init; } = "Bearer";

        public DateTime ExpiresAtUtc { get; init; }

        public int ExpiresInSeconds { get; init; }

        public MobileUserDto User { get; init; } = new();
    }

    /// <summary>Uniform response envelope for the mobile API.</summary>
    public sealed class MobileApiResponse<T>
    {
        public bool Success { get; init; }

        public string Message { get; init; } = string.Empty;

        public T? Data { get; init; }

        public IReadOnlyDictionary<string, string[]>? Errors { get; init; }

        public static MobileApiResponse<T> Ok(string message, T data) => new()
        {
            Success = true,
            Message = message,
            Data = data
        };

        public static MobileApiResponse<T> Fail(string message, IReadOnlyDictionary<string, string[]>? errors = null) => new()
        {
            Success = false,
            Message = message,
            Errors = errors
        };
    }
}
