using CrisisPlatform.Api.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CrisisPlatform.Api.Api.Controllers;

[ApiController]
[Produces("application/json")]
public abstract class ApiControllerBase : ControllerBase
{
    protected SessionUser Me => AuthService.FromPrincipal(User);
    protected IActionResult Ok<T>(T data) => base.Ok(new { data });
    protected IActionResult Created<T>(T data) => StatusCode(201, new { data });
}
