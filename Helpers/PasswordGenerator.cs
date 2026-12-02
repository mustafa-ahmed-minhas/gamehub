using System.Security.Cryptography;

namespace GameHub.Helpers
{
    public static class PasswordGenerator
    {
        private const string Uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        private const string Lowercase = "abcdefghijkmnopqrstuvwxyz";
        private const string Digits = "23456789";
        private const string Special = "!@#$%^&*?-";

        public static string Generate(int minLength, bool requireStrong)
        {
            var length = Math.Max(minLength, 8);
            var characters = new List<char>(length)
            {
                Uppercase[RandomNumberGenerator.GetInt32(Uppercase.Length)],
                Lowercase[RandomNumberGenerator.GetInt32(Lowercase.Length)],
                Digits[RandomNumberGenerator.GetInt32(Digits.Length)],
                Special[RandomNumberGenerator.GetInt32(Special.Length)]
            };

            const string pool = Uppercase + Lowercase + Digits + Special;
            while (characters.Count < length)
            {
                characters.Add(pool[RandomNumberGenerator.GetInt32(pool.Length)]);
            }

            for (var i = characters.Count - 1; i > 0; i--)
            {
                var j = RandomNumberGenerator.GetInt32(i + 1);
                (characters[i], characters[j]) = (characters[j], characters[i]);
            }

            return new string(characters.ToArray());
        }

        public static string? Validate(string password, int minLength, bool requireStrong)
        {
            var length = Math.Max(minLength, 8);
            if (password.Length < length)
            {
                return $"Temporary password must be at least {length} characters.";
            }

            if (requireStrong &&
                (!password.Any(char.IsUpper) ||
                 !password.Any(char.IsLower) ||
                 !password.Any(char.IsDigit) ||
                 !password.Any(ch => !char.IsLetterOrDigit(ch))))
            {
                return "Temporary password must include uppercase, lowercase, number and special character.";
            }

            return null;
        }
    }
}
