using StrojniNalog.Api.Models;

namespace StrojniNalog.Api.Data;

public static class DatabaseSeeder
{
    public static void Seed(AppDbContext context)
    {
        VrstaStoritve[] storitve =
        [
            new() { Naziv = "Izkop", Opis = "Izkopi z gradbeno mehanizacijo." },
            new() { Naziv = "Prevoz materiala", Opis = "Prevoz zemlje, peska in drugega materiala." },
            new() { Naziv = "Urejanje terena", Opis = "Izravnava in priprava terena." }
        ];
        // Samo v prazno tabelo, da se preimenovana storitev ne vrne s starim nazivom.
        if (!context.VrsteStoritev.Any())
            context.VrsteStoritev.AddRange(storitve);

        Stroj[] stroji =
        [
            new() { Oznaka = "BAG-01", Naziv = "Bager" },
            new() { Oznaka = "KAM-01", Naziv = "Tovornjak" }
        ];
        // Samo v prazno tabelo, da se stroj s spremenjeno oznako ne vrne s staro oznako.
        if (!context.Stroji.Any())
            context.Stroji.AddRange(stroji);

        context.SaveChanges();
    }
}
