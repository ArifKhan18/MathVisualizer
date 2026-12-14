namespace MathVisualizer.Domain.Entities;

public sealed record VectorAngleResult(
    Vector3D Vector,
    double Magnitude,
    bool IsZeroVector,
    string? Message,
    double CosAlpha,
    double CosBeta,
    double CosGamma,
    double RawAngleX,
    double RawAngleY,
    double RawAngleZ,
    double AcuteAngleX,
    double AcuteAngleY,
    double AcuteAngleZ);
