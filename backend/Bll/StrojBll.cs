using Microsoft.EntityFrameworkCore;
using StrojniNalog.Api.Bll.Enums;
using StrojniNalog.Api.Data;
using StrojniNalog.Api.DTO.Stroji;
using StrojniNalog.Api.Models;

namespace StrojniNalog.Api.Bll;

public class StrojBll(AppDbContext context)
{
    public async Task<List<StrojDto>> PridobiRazpolozljiveAsync(CancellationToken cancellationToken = default)
    {
        return await context.Stroji
            .AsNoTracking()
            .Where(x => x.Razpolozljiv)
            .OrderBy(x => x.Oznaka)
            .Select(x => new StrojDto
            {
                Id = x.Id,
                Oznaka = x.Oznaka,
                Naziv = x.Naziv,
                Opis = x.Opis,
                Razpolozljiv = x.Razpolozljiv
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<List<StrojDto>> PridobiVseAsync(CancellationToken cancellationToken = default)
    {
        return await context.Stroji
            .AsNoTracking()
            .OrderBy(x => x.Oznaka)
            .Select(x => new StrojDto
            {
                Id = x.Id,
                Oznaka = x.Oznaka,
                Naziv = x.Naziv,
                Opis = x.Opis,
                Razpolozljiv = x.Razpolozljiv
            })
            .ToListAsync(cancellationToken);
    }

    // Vrne null, ko oznako že uporablja drug stroj.
    public async Task<StrojDto?> UstvariAsync(ShraniStrojDto dto, CancellationToken cancellationToken = default)
    {
        var oznaka = dto.Oznaka.Trim();

        // shortcut: sočasni shranjevanji z isto oznako → drugo pade na IX_Stroji_Oznaka (500, podvojitve ni); ulov UniqueViolation kot v DelovniNalogBll, če se pojavi v praksi.
        if (await context.Stroji.AnyAsync(x => x.Oznaka == oznaka, cancellationToken))
            return null;

        var stroj = new Stroj
        {
            Oznaka = oznaka,
            Naziv = dto.Naziv.Trim(),
            Opis = PocistiOpis(dto.Opis),
            Razpolozljiv = true
        };

        context.Stroji.Add(stroj);
        await context.SaveChangesAsync(cancellationToken);

        return new StrojDto
        {
            Id = stroj.Id,
            Oznaka = stroj.Oznaka,
            Naziv = stroj.Naziv,
            Opis = stroj.Opis,
            Razpolozljiv = stroj.Razpolozljiv
        };
    }

    public async Task<ShranjevanjeStrojaRezultat> PosodobiAsync(int id, ShraniStrojDto dto, CancellationToken cancellationToken = default)
    {
        var stroj = await context.Stroji.FindAsync([id], cancellationToken);

        if (stroj is null)
            return ShranjevanjeStrojaRezultat.NeObstaja;

        var oznaka = dto.Oznaka.Trim();

        // shortcut: kot v UstvariAsync, sočasno shranjevanje iste oznake vrne 500.
        if (await context.Stroji.AnyAsync(x => x.Oznaka == oznaka && x.Id != id, cancellationToken))
            return ShranjevanjeStrojaRezultat.OznakaZeObstaja;

        stroj.Oznaka = oznaka;
        stroj.Naziv = dto.Naziv.Trim();
        stroj.Opis = PocistiOpis(dto.Opis);
        stroj.Razpolozljiv = dto.Razpolozljiv;
        await context.SaveChangesAsync(cancellationToken);

        return ShranjevanjeStrojaRezultat.Uspeh;
    }

    private static string? PocistiOpis(string? opis)
    {
        return string.IsNullOrWhiteSpace(opis) ? null : opis.Trim();
    }
}