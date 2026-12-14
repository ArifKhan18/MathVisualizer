using MathVisualizer.Application.Factories;
using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;

namespace MathVisualizer.Application.Services;

public sealed class SectionRatioService : ISectionRatioService
{
    private readonly IDivisionStrategyFactory _strategyFactory;

    public SectionRatioService(IDivisionStrategyFactory strategyFactory)
    {
        _strategyFactory = strategyFactory;
    }

    public SectionRatioResult Calculate(Point2D p, Point2D q, double m1, double m2)
    {
        var internalStrategy = _strategyFactory.Create(DivisionType.Internal);
        var externalStrategy = _strategyFactory.Create(DivisionType.External);

        var internalPoint = internalStrategy.Calculate(p, q, m1, m2);
        var externalPoint = externalStrategy.Calculate(p, q, m1, m2);

        var isInternalUndefined = internalPoint is null;
        var isExternalUndefined = externalPoint is null;

        return new SectionRatioResult(
            InternalPoint: internalPoint,
            IsInternalUndefined: isInternalUndefined,
            InternalMessage: isInternalUndefined
                ? "Internal division is undefined when m1 + m2 = 0 (division by zero)."
                : null,
            ExternalPoint: externalPoint,
            IsExternalUndefined: isExternalUndefined,
            ExternalMessage: isExternalUndefined
                ? "External division is undefined when m1 = m2 (denominator m1 - m2 = 0; point lies at infinity)."
                : null);
    }
}
