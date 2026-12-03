using System.ComponentModel.DataAnnotations;

namespace GameHub.Models.ViewModels
{
    public class CustomerSetupPasswordViewModel
    {
        [Required, DataType(DataType.Password)]
        public string NewPassword { get; set; } = string.Empty;

        [Required, DataType(DataType.Password)]
        [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
        public string ConfirmPassword { get; set; } = string.Empty;
    }
}
