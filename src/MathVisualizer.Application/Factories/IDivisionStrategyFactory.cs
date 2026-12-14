using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;

namespace MathVisualizer.Application.Factories;

public interface IDivisionStrategyFactory
{
    IDivisionStrategy Create(DivisionType divisionType);
}
