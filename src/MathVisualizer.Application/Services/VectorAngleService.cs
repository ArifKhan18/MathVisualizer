using MathVisualizer.Domain.Entities;
using MathVisualizer.Domain.Interfaces;

namespace MathVisualizer.Application.Services;

public sealed class VectorAngleService : IVectorAngleService
{
    private const double Epsilon = 1e-12;
    private const double RadiansToDegrees = 180.0 / Math.PI;

    public VectorAngleResult Calculate(Point3D p, Point3D q)
    {
        var vector = Vector3D.FromPoints(p, q);
        var magnitude = vector.Magnitude;

        if (magnitude < Epsilon)
        {
            return new VectorAngleResult(
                Vector: vector,
                Magnitude: 0.0,
                IsZeroVector: true,
                Message: "Points P and Q are identical, resulting in a zero vector. Direction cosines and angles are undefined.",
                CosAlpha: 0.0,
                CosBeta: 0.0,
                CosGamma: 0.0,
                RawAngleX: 0.0,
                RawAngleY: 0.0,
                RawAngleZ: 0.0,
                AcuteAngleX: 0.0,
                AcuteAngleY: 0.0,
                AcuteAngleZ: 0.0);
        }

        var cosAlpha = Math.Clamp(vector.X / magnitude, -1.0, 1.0);
        var cosBeta = Math.Clamp(vector.Y / magnitude, -1.0, 1.0);
        var cosGamma = Math.Clamp(vector.Z / magnitude, -1.0, 1.0);

        var rawAngleX = Math.Acos(cosAlpha) * RadiansToDegrees;
        var rawAngleY = Math.Acos(cosBeta) * RadiansToDegrees;
        var rawAngleZ = Math.Acos(cosGamma) * RadiansToDegrees;

        var acuteAngleX = ToAcute(rawAngleX);
        var acuteAngleY = ToAcute(rawAngleY);
        var acuteAngleZ = ToAcute(rawAngleZ);

        return new VectorAngleResult(
            Vector: new Vector3D(Normalize(vector.X), Normalize(vector.Y), Normalize(vector.Z)),
            Magnitude: Normalize(magnitude),
            IsZeroVector: false,
            Message: null,
            CosAlpha: Normalize(cosAlpha),
            CosBeta: Normalize(cosBeta),
            CosGamma: Normalize(cosGamma),
            RawAngleX: Normalize(rawAngleX),
            RawAngleY: Normalize(rawAngleY),
            RawAngleZ: Normalize(rawAngleZ),
            AcuteAngleX: Normalize(acuteAngleX),
            AcuteAngleY: Normalize(acuteAngleY),
            AcuteAngleZ: Normalize(acuteAngleZ));
    }

    private static double ToAcute(double angleDegrees) =>
        angleDegrees > 90.0 ? 180.0 - angleDegrees : angleDegrees;

    private static double Normalize(double value) =>
        Math.Abs(value) < Epsilon ? 0.0 : Math.Round(value, 6);
}
