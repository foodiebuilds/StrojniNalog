using Microsoft.EntityFrameworkCore;
using StrojniNalog.Api.Data;
using StrojniNalog.Api.DTO.Storitve;
using StrojniNalog.Api.Models;

namespace StrojniNalog.Api.Bll;

public class VrstaStoritveBll(AppDbContext context)
{
    public async Task<List<VrstaStoritveDto>> PridobiVseAsync(CancellationToken cancellationToken = default)
    {
        return await context.VrsteStoritev
            .AsNoTracking()
            .OrderBy(x => x.Naziv)
            .Select(x => new VrstaStoritveDto
            {
                Id = x.Id,
                Naziv = x.Naziv,
                Opis = x.Opis,
                Aktivna = x.Aktivna
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<VrstaStoritveDto> UstvariAsync(ShraniVrstoStoritveDto dto, CancellationToken cancellationToken = default)
    {
        var storitev = new VrstaStoritve
        {
            Naziv = dto.Naziv.Trim(),
            Opis = PocistiOpis(dto.Opis),
            Aktivna = true
        };

        context.VrsteStoritev.Add(storitev);
        await context.SaveChangesAsync(cancellationToken);

        return new VrstaStoritveDto
        {
            Id = storitev.Id,
            Naziv = storitev.Naziv,
            Opis = storitev.Opis,
            Aktivna = storitev.Aktivna
        };
    }

    public async Task<bool> PosodobiAsync(int id, ShraniVrstoStoritveDto dto, CancellationToken cancellationToken = default)
    {
        var naziv = dto.Naziv.Trim();
        var opis = PocistiOpis(dto.Opis);

        var spremenjeno = await context.VrsteStoritev
            .Where(x => x.Id == id)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(x => x.Naziv, naziv)
                .SetProperty(x => x.Opis, opis)
                .SetProperty(x => x.Aktivna, dto.Aktivna),
                cancellationToken);

        return spremenjeno == 1;
    }

    private static string? PocistiOpis(string? opis)
    {
        return string.IsNullOrWhiteSpace(opis) ? null : opis.Trim();
    }
}
