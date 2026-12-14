# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy solution and project files first for Docker layer caching
COPY MathVisualizer.sln ./
COPY src/MathVisualizer.Domain/MathVisualizer.Domain.csproj src/MathVisualizer.Domain/
COPY src/MathVisualizer.Application/MathVisualizer.Application.csproj src/MathVisualizer.Application/
COPY src/MathVisualizer.Web/MathVisualizer.Web.csproj src/MathVisualizer.Web/

RUN dotnet restore MathVisualizer.sln

# Copy source code and publish Release build
COPY src/ src/
RUN dotnet publish src/MathVisualizer.Web/MathVisualizer.Web.csproj -c Release -o /app/publish --no-restore

# Stage 2: Minimal ASP.NET Core 8 Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish ./

ENV ASPNETCORE_ENVIRONMENT=Production
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080} exec dotnet MathVisualizer.Web.dll"]
