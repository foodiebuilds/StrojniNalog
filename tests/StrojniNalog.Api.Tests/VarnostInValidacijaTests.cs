using System.ComponentModel.DataAnnotations;
using System.Reflection;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using StrojniNalog.Api.Controllers;
using StrojniNalog.Api.DTO.Narocila;
using StrojniNalog.Api.DTO.Storitve;
using StrojniNalog.Api.DTO.Stroji;
using StrojniNalog.Api.Security;

namespace StrojniNalog.Api.Tests;

public class VarnostInValidacijaTests
{
    [Fact]
    public async Task VlogeIzKeycloakaPostanejoClaimi()
    {
        var identiteta = new ClaimsIdentity(
            [new Claim("realm_access", """{"roles":["organizator","offline_access"]}""")],
            "test");
        var transformacija = new KeycloakRolesTransformation();

        var rezultat = await transformacija.TransformAsync(new ClaimsPrincipal(identiteta));

        Assert.True(rezultat.IsInRole("organizator"));
        Assert.False(rezultat.IsInRole("offline_access"));
    }

    [Fact]
    public void PraznoNarociloNiVeljavno()
    {
        var dto = new UstvariNarociloDto();
        var napake = new List<ValidationResult>();

        var veljavno = Validator.TryValidateObject(dto, new ValidationContext(dto), napake, validateAllProperties: true);

        Assert.False(veljavno);
        Assert.Contains(napake, napaka => napaka.ErrorMessage == "Izberite vrsto storitve.");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void StoritevBrezNazivaNiVeljavna(string naziv)
    {
        var dto = new ShraniVrstoStoritveDto { Naziv = naziv };
        var napake = new List<ValidationResult>();

        var veljavno = Validator.TryValidateObject(dto, new ValidationContext(dto), napake, validateAllProperties: true);

        Assert.False(veljavno);
        Assert.Contains(napake, napaka => napaka.ErrorMessage == "Vnesite naziv storitve.");
    }

    [Fact]
    public void StoritevBrezOpisaJeVeljavna()
    {
        var dto = new ShraniVrstoStoritveDto { Naziv = "Izkop" };

        var veljavno = Validator.TryValidateObject(dto, new ValidationContext(dto), [], validateAllProperties: true);

        Assert.True(veljavno);
    }

    [Theory]
    [InlineData(nameof(VrsteStoritevController.Seznam))]
    [InlineData(nameof(VrsteStoritevController.Ustvari))]
    [InlineData(nameof(VrsteStoritevController.Posodobi))]
    public void UrejanjeStoritevJeDovoljenoSamoOrganizatorju(string akcija)
    {
        var atribut = typeof(VrsteStoritevController).GetMethod(akcija)!.GetCustomAttribute<AuthorizeAttribute>();

        Assert.Equal(AppRoles.Organizator, atribut?.Roles);
    }

    [Theory]
    [InlineData("", "Bager", "Vnesite oznako stroja.")]
    [InlineData("   ", "Bager", "Vnesite oznako stroja.")]
    [InlineData("BAG-02", "", "Vnesite naziv stroja.")]
    [InlineData("BAG-02", "   ", "Vnesite naziv stroja.")]
    public void StrojBrezOznakeAliNazivaNiVeljaven(string oznaka, string naziv, string sporocilo)
    {
        var dto = new ShraniStrojDto { Oznaka = oznaka, Naziv = naziv };
        var napake = new List<ValidationResult>();

        var veljavno = Validator.TryValidateObject(dto, new ValidationContext(dto), napake, validateAllProperties: true);

        Assert.False(veljavno);
        Assert.Contains(napake, napaka => napaka.ErrorMessage == sporocilo);
    }

    [Fact]
    public void StrojBrezOpisaJeVeljaven()
    {
        var dto = new ShraniStrojDto { Oznaka = "BAG-02", Naziv = "Bager" };

        var veljavno = Validator.TryValidateObject(dto, new ValidationContext(dto), [], validateAllProperties: true);

        Assert.True(veljavno);
    }

    [Fact]
    public void UrejanjeStrojevJeDovoljenoSamoOrganizatorju()
    {
        var atribut = typeof(StrojiController).GetCustomAttribute<AuthorizeAttribute>();
        var anonimneAkcije = typeof(StrojiController)
            .GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
            .Where(metoda => metoda.GetCustomAttribute<AllowAnonymousAttribute>() is not null);

        Assert.Equal(AppRoles.Organizator, atribut?.Roles);
        Assert.Empty(anonimneAkcije);
    }
}
