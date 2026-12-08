using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrojniNalog.Api.Bll;
using StrojniNalog.Api.DTO.Storitve;
using StrojniNalog.Api.Security;

namespace StrojniNalog.Api.Controllers;

[ApiController]
[Route("api/vrste-storitev")]
[Authorize]
public class VrsteStoritevController(NarociloBll narociloBll, VrstaStoritveBll vrstaStoritveBll) : ControllerBase
{
    [HttpGet("aktivne")]
    public async Task<ActionResult<List<VrstaStoritveDto>>> Aktivne(CancellationToken cancellationToken)
    {
        return Ok(await narociloBll.PridobiAktivneStoritveAsync(cancellationToken));
    }

    [HttpGet]
    [Authorize(Roles = AppRoles.Organizator)]
    public async Task<ActionResult<List<VrstaStoritveDto>>> Seznam(CancellationToken cancellationToken)
    {
        return Ok(await vrstaStoritveBll.PridobiVseAsync(cancellationToken));
    }

    [HttpPost]
    [Authorize(Roles = AppRoles.Organizator)]
    public async Task<ActionResult<VrstaStoritveDto>> Ustvari([FromBody] ShraniVrstoStoritveDto dto, CancellationToken cancellationToken)
    {
        var storitev = await vrstaStoritveBll.UstvariAsync(dto, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, storitev);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = AppRoles.Organizator)]
    public async Task<IActionResult> Posodobi(int id, [FromBody] ShraniVrstoStoritveDto dto, CancellationToken cancellationToken)
    {
        if (!await vrstaStoritveBll.PosodobiAsync(id, dto, cancellationToken))
        {
            return Problem(
                detail: "Storitev ne obstaja.",
                statusCode: StatusCodes.Status404NotFound);
        }

        return NoContent();
    }
}
