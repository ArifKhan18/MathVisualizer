using MathVisualizer.Domain.Entities;

namespace MathVisualizer.Application.DTOs;

public sealed record Point2DDto(double X, double Y);

public sealed class SectionRatioResponse
{
    public Point2DDto PointP { get; init; } = new(0, 0);
    public Point2DDto PointQ { get; init; } = new(0, 0);
    public double M1 { get; init; }
    public double M2 { get; init; }
    public Point2DDto? InternalPoint { get; init; }
    public bool IsInternalUndefined { get; init; }
    public string? InternalMessage { get; init; }
    public Point2DDto? ExternalPoint { get; init; }
    public bool IsExternalUndefined { get; init; }
    public string? ExternalMessage { get; init; }

    public static SectionRatioResponse FromDomain(
        Point2D p,
        Point2D q,
        double m1,
        double m2,
        SectionRatioResult result) =>
        new()
        {
            PointP = new Point2DDto(p.X, p.Y),
            PointQ = new Point2DDto(q.X, q.Y),
            M1 = m1,
            M2 = m2,
            InternalPoint = result.InternalPoint is null
                ? null
                : new Point2DDto(result.InternalPoint.X, result.InternalPoint.Y),
            IsInternalUndefined = result.IsInternalUndefined,
            InternalMessage = result.InternalMessage,
            ExternalPoint = result.ExternalPoint is null
                ? null
                : new Point2DDto(result.ExternalPoint.X, result.ExternalPoint.Y),
            IsExternalUndefined = result.IsExternalUndefined,
            ExternalMessage = result.ExternalMessage
        };
}
