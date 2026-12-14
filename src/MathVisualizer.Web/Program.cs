using MathVisualizer.Application.Factories;
using MathVisualizer.Application.Services;
using MathVisualizer.Application.Strategies;
using MathVisualizer.Domain.Interfaces;

var builder = WebApplication.CreateBuilder(args);

var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port) &&
    string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("ASPNETCORE_URLS")))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddControllersWithViews();

// Strategy & Factory registrations (SOLID: OCP & DIP)
builder.Services.AddSingleton<IDivisionStrategy, InternalDivisionStrategy>();
builder.Services.AddSingleton<IDivisionStrategy, ExternalDivisionStrategy>();
builder.Services.AddSingleton<IDivisionStrategyFactory, DivisionStrategyFactory>();

// Application service registrations
builder.Services.AddScoped<ISectionRatioService, SectionRatioService>();
builder.Services.AddScoped<IVectorAngleService, VectorAngleService>();

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/SectionRatio/Index");
    app.UseHsts();
}

app.UseStaticFiles();
app.UseRouting();

app.MapGet("/health", () => Results.Ok(new { status = "healthy", service = "MathVisualizer" }));

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=SectionRatio}/{action=Index}/{id?}");

app.Run();
