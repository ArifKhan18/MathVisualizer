using MathVisualizer.Application.DTOs;
using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace MathVisualizer.Web.Controllers;

public sealed class SectionRatioController : Controller
{
    private readonly ISectionRatioService _sectionRatioService;

    public SectionRatioController(ISectionRatioService sectionRatioService)
    {
        _sectionRatioService = sectionRatioService;
    }

    [HttpGet]
    public IActionResult Index()
    {
        return View();
    }

    [HttpPost]
    public IActionResult Calculate([FromBody] SectionRatioRequest? request)
    {
        if (request is null ||
            !IsFinite(request.X1, request.Y1, request.X2, request.Y2, request.M1, request.M2))
        {
            return BadRequest(new { error = "Please provide valid finite numeric values for all coordinates and ratio terms." });
        }

        var pointP = new Point2D(request.X1, request.Y1);
        var pointQ = new Point2D(request.X2, request.Y2);

        var result = _sectionRatioService.Calculate(pointP, pointQ, request.M1, request.M2);
        var response = SectionRatioResponse.FromDomain(pointP, pointQ, request.M1, request.M2, result);

        return Ok(response);
    }

    private static bool IsFinite(params double[] values) =>
        values.All(double.IsFinite);
}
