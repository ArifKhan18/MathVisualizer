using MathVisualizer.Domain.Entities;

namespace MathVisualizer.Domain.Interfaces;

public interface ISectionRatioService
{
    SectionRatioResult Calculate(Point2D p, Point2D q, double m1, double m2);
}
