using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;

namespace MathVisualizer.Application.Strategies;

public sealed class ExternalDivisionStrategy : IDivisionStrategy
{
    private const double Epsilon = 1e-12;

    public DivisionType Type => DivisionType.External;

    public Point2D? Calculate(Point2D p, Point2D q, double m1, double m2)
    {
        var denominator = m1 - m2;
        if (Math.Abs(denominator) < Epsilon)
        {
            return null;
        }

        var x = Normalize(((m1 * q.X) - (m2 * p.X)) / denominator);
        var y = Normalize(((m1 * q.Y) - (m2 * p.Y)) / denominator);
        return new Point2D(x, y);
    }

    private static double Normalize(double value) =>
        Math.Abs(value) < Epsilon ? 0.0 : Math.Round(value, 6);
}
