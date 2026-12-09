using System.ComponentModel.DataAnnotations;

namespace StrojniNalog.Api.DTO.Stroji;

public class ShraniStrojDto
{
    [Required(ErrorMessage = "Vnesite oznako stroja.")]
    public string Oznaka { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vnesite naziv stroja.")]
    public string Naziv { get; set; } = string.Empty;

    public string? Opis { get; set; }

    public bool Razpolozljiv { get; set; }
}
