namespace StrojniNalog.Api.DTO.Stroji;

public class StrojDto
{
    public int Id { get; init; }
    public string Oznaka { get; init; } = string.Empty;
    public string Naziv { get; init; } = string.Empty;
    public string? Opis { get; init; }
    public bool Razpolozljiv { get; init; }
}