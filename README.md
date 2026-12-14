# MathVisualizer

Interactive 2D & 3D Geometry Visualizer built with **C# ASP.NET Core 8 MVC**, **Clean Architecture**, and **SOLID** principles.

- **Live Demo (Render.com):** https://mathvisualizer-58hu.onrender.com
- **Canva Presentation (5 Slides):** https://www.canva.com/d/Rmd219sBf4ehbp7

## Architecture

```
MathVisualizer.Web  -->  MathVisualizer.Application  -->  MathVisualizer.Domain
```

- **`MathVisualizer.Domain`**: Pure entities (`Point2D`, `Point3D`, `Vector3D`, `DivisionType`, `SectionRatioResult`, `VectorAngleResult`) and interfaces (`IDivisionStrategy`, `ISectionRatioService`, `IVectorAngleService`).
- **`MathVisualizer.Application`**: Request/Response DTOs, Strategy Pattern (`InternalDivisionStrategy`, `ExternalDivisionStrategy`), Factory Pattern (`DivisionStrategyFactory`), and calculation services (`SectionRatioService`, `VectorAngleService`).
- **`MathVisualizer.Web`**: ASP.NET Core 8 MVC controllers, built-in Dependency Injection wiring in `Program.cs`, responsive Razor views, HTML5 `<canvas>` 2D plotter, and interactive Three.js 3D viewer with `OrbitControls`.

## Features

1. **2D Section Ratio**: Computes Internal division point $R$ and External division point $R'$ (gracefully handling $m_1 = m_2$) with one-click Demo (`P(2, 3), Q(8, 9), m1 = 2, m2 = 1`) and HTML5 Canvas coordinate visualization.
2. **3D Vector Acute Angles**: Computes vector $\vec{PQ}$, magnitude $|\vec{PQ}|$, direction cosines, raw angles, and acute coordinate-axis angles ($\theta > 90^\circ \Rightarrow 180^\circ - \theta$) with one-click Demo (`P(1, -3, 2), Q(3, -5, 1)`) and interactive Three.js WebGL visualization.

## Running Locally

```bash
dotnet build MathVisualizer.sln
dotnet run --project src/MathVisualizer.Web/MathVisualizer.Web.csproj --urls http://localhost:5055
```

## Docker & Render.com

```bash
docker build -t mathvisualizer .
docker run -p 8080:8080 -e PORT=8080 mathvisualizer
```
