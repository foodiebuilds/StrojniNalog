using System.ComponentModel.DataAnnotations;

namespace StrojniNalog.Api.DTO.Storitve;

public class ShraniVrstoStoritveDto
{
    [Required(ErrorMessage = "Vnesite naziv storitve.")]
    public string Naziv { get; set; } = string.Empty;

    public string? Opis { get; set; }

    public bool Aktivna { get; set; }
}
