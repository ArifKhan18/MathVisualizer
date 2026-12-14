namespace MathVisualizer.Domain.Entities;

public sealed record SectionRatioResult(
    Point2D? InternalPoint,
    bool IsInternalUndefined,
    string? InternalMessage,
    Point2D? ExternalPoint,
    bool IsExternalUndefined,
    string? ExternalMessage);
