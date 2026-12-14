namespace MathVisualizer.Domain.Entities;

public sealed record Vector3D(double X, double Y, double Z)
{
    public double Magnitude => Math.Sqrt((X * X) + (Y * Y) + (Z * Z));

    public static Vector3D FromPoints(Point3D start, Point3D end) =>
        new(end.X - start.X, end.Y - start.Y, end.Z - start.Z);
}
