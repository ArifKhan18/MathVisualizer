using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;

namespace MathVisualizer.Application.Factories;

public sealed class DivisionStrategyFactory : IDivisionStrategyFactory
{
    private readonly IReadOnlyDictionary<DivisionType, IDivisionStrategy> _strategies;

    public DivisionStrategyFactory(IEnumerable<IDivisionStrategy> strategies)
    {
        _strategies = strategies.ToDictionary(s => s.Type);
    }

    public IDivisionStrategy Create(DivisionType divisionType)
    {
        if (_strategies.TryGetValue(divisionType, out var strategy))
        {
            return strategy;
        }

        throw new NotSupportedException($"Division strategy '{divisionType}' is not registered.");
    }
}
