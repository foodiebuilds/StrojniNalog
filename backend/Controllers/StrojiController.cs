using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StrojniNalog.Api.Bll;
using StrojniNalog.Api.Bll.Enums;
using StrojniNalog.Api.DTO.Stroji;
using StrojniNalog.Api.Security;

namespace StrojniNalog.Api.Controllers;

[ApiController]
[Route("api/stroji")]
[Authorize(Roles = AppRoles.Organizator)]
public class StrojiController(StrojBll strojBll) : ControllerBase
{
    [HttpGet("razpolozljivi")]
    public async Task<ActionResult<List<StrojDto>>> Razpolozljivi(
        CancellationToken cancellationToken)
    {
        var stroji = await strojBll.PridobiRazpolozljiveAsync(cancellationToken);
        return Ok(stroji);
    }

    [HttpGet]
    public async Task<ActionResult<List<StrojDto>>> Seznam(CancellationToken cancellationToken)
    {
        return Ok(await strojBll.PridobiVseAsync(cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<StrojDto>> Ustvari([FromBody] ShraniStrojDto dto, CancellationToken cancellationToken)
    {
        var stroj = await strojBll.UstvariAsync(dto, cancellationToken);

        if (stroj is null)
            return OznakaZeObstaja();

        return StatusCode(StatusCodes.Status201Created, stroj);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Posodobi(int id, [FromBody] ShraniStrojDto dto, CancellationToken cancellationToken)
    {
        return await strojBll.PosodobiAsync(id, dto, cancellationToken) switch
        {
            ShranjevanjeStrojaRezultat.Uspeh => NoContent(),
            ShranjevanjeStrojaRezultat.NeObstaja => Problem(
                detail: "Stroj ne obstaja.",
                statusCode: StatusCodes.Status404NotFound),
            ShranjevanjeStrojaRezultat.OznakaZeObstaja => OznakaZeObstaja(),
            _ => throw new InvalidOperationException("Neznan rezultat shranjevanja stroja.")
        };
    }

    private ActionResult OznakaZeObstaja()
    {
        ModelState.AddModelError(nameof(ShraniStrojDto.Oznaka), "Stroj s to oznako že obstaja.");
        return ValidationProblem(ModelState);
    }
}
