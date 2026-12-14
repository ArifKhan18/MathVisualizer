using System.Globalization;
using MathVisualizer.Domain.Entities;

namespace MathVisualizer.Application.DTOs;

public sealed record Point3DDto(double X, double Y, double Z);

public sealed class VectorAngleResponse
{
    public Point3DDto PointP { get; init; } = new(0, 0, 0);
    public Point3DDto PointQ { get; init; } = new(0, 0, 0);
    public Point3DDto Vector { get; init; } = new(0, 0, 0);
    public string VectorNotation { get; init; } = string.Empty;
    public double Magnitude { get; init; }
    public bool IsZeroVector { get; init; }
    public string? Message { get; init; }
    public double CosAlpha { get; init; }
    public double CosBeta { get; init; }
    public double CosGamma { get; init; }
    public double RawAngleX { get; init; }
    public double RawAngleY { get; init; }
    public double RawAngleZ { get; init; }
    public double AcuteAngleX { get; init; }
    public double AcuteAngleY { get; init; }
    public double AcuteAngleZ { get; init; }

    public static VectorAngleResponse FromDomain(Point3D p, Point3D q, VectorAngleResult result) =>
        new()
        {
            PointP = new Point3DDto(p.X, p.Y, p.Z),
            PointQ = new Point3DDto(q.X, q.Y, q.Z),
            Vector = new Point3DDto(result.Vector.X, result.Vector.Y, result.Vector.Z),
            VectorNotation = FormatVector(result.Vector),
            Magnitude = result.Magnitude,
            IsZeroVector = result.IsZeroVector,
            Message = result.Message,
            CosAlpha = result.CosAlpha,
            CosBeta = result.CosBeta,
            CosGamma = result.CosGamma,
            RawAngleX = result.RawAngleX,
            RawAngleY = result.RawAngleY,
            RawAngleZ = result.RawAngleZ,
            AcuteAngleX = result.AcuteAngleX,
            AcuteAngleY = result.AcuteAngleY,
            AcuteAngleZ = result.AcuteAngleZ
        };

    private static string FormatVector(Vector3D v)
    {
        static string FormatNum(double n) =>
            Math.Abs(n) < 1e-12 ? "0" : Math.Round(n, 4).ToString("0.####", CultureInfo.InvariantCulture);

        static string FormatTerm(double val, string unit, bool isFirst)
        {
            var absVal = Math.Abs(val);
            var sign = val < 0 ? (isFirst ? "-" : " - ") : (isFirst ? "" : " + ");
            var coeff = Math.Abs(absVal - 1.0) < 1e-12 ? "" : FormatNum(absVal);
            return $"{sign}{coeff}{unit}";
        }

        return string.Concat(
            FormatTerm(v.X, "i", isFirst: true),
            FormatTerm(v.Y, "j", isFirst: false),
            FormatTerm(v.Z, "k", isFirst: false));
    }
}
