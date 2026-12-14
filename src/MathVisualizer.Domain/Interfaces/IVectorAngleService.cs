using MathVisualizer.Domain.Entities;

namespace MathVisualizer.Domain.Interfaces;

public interface IVectorAngleService
{
    VectorAngleResult Calculate(Point3D p, Point3D q);
}
