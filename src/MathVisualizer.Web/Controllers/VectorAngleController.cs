using MathVisualizer.Application.DTOs;
using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace MathVisualizer.Web.Controllers;

public sealed class VectorAngleController : Controller
{
    private readonly IVectorAngleService _vectorAngleService;

    public VectorAngleController(IVectorAngleService vectorAngleService)
    {
        _vectorAngleService = vectorAngleService;
    }

    [HttpGet]
    public IActionResult Index()
    {
        return View();
    }

    [HttpPost]
    public IActionResult Calculate([FromBody] VectorAngleRequest? request)
    {
        if (request is null ||
            !IsFinite(request.X1, request.Y1, request.Z1, request.X2, request.Y2, request.Z2))
        {
            return BadRequest(new { error = "Please provide valid finite numeric values for all 3D coordinates." });
        }

        var pointP = new Point3D(request.X1, request.Y1, request.Z1);
        var pointQ = new Point3D(request.X2, request.Y2, request.Z2);

        var result = _vectorAngleService.Calculate(pointP, pointQ);
        var response = VectorAngleResponse.FromDomain(pointP, pointQ, result);

        return Ok(response);
    }

    private static bool IsFinite(params double[] values) =>
        values.All(double.IsFinite);
}
