USE [TossiMotors];
GO
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRY
BEGIN TRANSACTION;
-- Sólo una base sin catálogo ni institucional; evita duplicar o pisar datos.
IF EXISTS (SELECT 1 FROM dbo.Vehicles WITH (TABLOCKX, HOLDLOCK))
   OR EXISTS (SELECT 1 FROM dbo.Categories WITH (TABLOCKX, HOLDLOCK))
   OR EXISTS (SELECT 1 FROM dbo.BusinessInfo WITH (TABLOCKX, HOLDLOCK))
    THROW 51001, 'Precarga rechazada: ya existen datos. No se borro ni reemplazo informacion.', 1;

INSERT dbo.Categories (name, description) VALUES
    (N'Hatchback', N'Autos compactos de cinco puertas.'),
    (N'Sedán', N'Autos con baúl independiente.'),
    (N'SUV', N'Utilitarios deportivos.'),
    (N'Pickup', N'Camionetas con caja de carga.');

-- Precios sintéticos para pruebas; la moneda comercial sigue pendiente.
INSERT dbo.Vehicles (categoryId, brand, model, version, year, [condition], price, description, fuelType, transmission, mileage)
SELECT c.id, v.brand, v.model, v.version, v.year, v.[condition], v.price,
       CONCAT(N'Unidad de demostración: ', v.brand, N' ', v.model, N'. Datos sintéticos del TPO.'),
       v.fuelType, v.transmission, v.mileage
FROM (VALUES
 (N'Hatchback', N'Toyota', N'Yaris', N'XS', 2026, N'ZERO_KM', 28000000.00, N'Nafta', N'Manual', 0),
 (N'Hatchback', N'Peugeot', N'208', N'Active', 2025, N'USED', 24500000.00, N'Nafta', N'Manual', 12000),
 (N'Hatchback', N'Volkswagen', N'Polo', N'Track', 2026, N'ZERO_KM', 27000000.00, N'Nafta', N'Manual', 0),
 (N'Hatchback', N'Fiat', N'Argo', N'Drive', 2023, N'USED', 19500000.00, N'Nafta', N'Manual', 38000),
 (N'Hatchback', N'Chevrolet', N'Onix', N'LT', 2024, N'USED', 23000000.00, N'Nafta', N'Manual', 25000),
 (N'Sedán', N'Toyota', N'Corolla', N'XEI', 2026, N'ZERO_KM', 42000000.00, N'Nafta', N'Automática', 0),
 (N'Sedán', N'Nissan', N'Versa', N'Advance', 2024, N'USED', 29000000.00, N'Nafta', N'Automática', 28000),
 (N'Sedán', N'Fiat', N'Cronos', N'Drive', 2026, N'ZERO_KM', 26000000.00, N'Nafta', N'Manual', 0),
 (N'Sedán', N'Volkswagen', N'Virtus', N'Comfortline', 2023, N'USED', 28500000.00, N'Nafta', N'Automática', 43000),
 (N'Sedán', N'Chevrolet', N'Cruze', N'LTZ', 2022, N'USED', 27000000.00, N'Nafta', N'Automática', 56000),
 (N'SUV', N'Toyota', N'Corolla Cross', N'XEI', 2026, N'ZERO_KM', 48000000.00, N'Nafta', N'Automática', 0),
 (N'SUV', N'Volkswagen', N'T-Cross', N'Comfortline', 2024, N'USED', 34000000.00, N'Nafta', N'Automática', 22000),
 (N'SUV', N'Jeep', N'Renegade', N'Sport', 2023, N'USED', 31000000.00, N'Nafta', N'Automática', 41000),
 (N'SUV', N'Chevrolet', N'Tracker', N'LTZ', 2025, N'USED', 36500000.00, N'Nafta', N'Automática', 15000),
 (N'SUV', N'Nissan', N'Kicks', N'Advance', 2024, N'USED', 33000000.00, N'Nafta', N'Automática', 26000),
 (N'Pickup', N'Toyota', N'Hilux', N'SRV', 2026, N'ZERO_KM', 61000000.00, N'Diésel', N'Automática', 0),
 (N'Pickup', N'Ford', N'Ranger', N'XLS', 2025, N'USED', 55000000.00, N'Diésel', N'Automática', 18000),
 (N'Pickup', N'Volkswagen', N'Amarok', N'Comfortline', 2023, N'USED', 49000000.00, N'Diésel', N'Automática', 62000),
 (N'Pickup', N'Nissan', N'Frontier', N'XE', 2024, N'USED', 46000000.00, N'Diésel', N'Manual', 36000),
 (N'Pickup', N'Chevrolet', N'S10', N'LT', 2022, N'USED', 40500000.00, N'Diésel', N'Manual', 74000)
) AS v(category, brand, model, version, year, [condition], price, fuelType, transmission, mileage)
JOIN dbo.Categories AS c ON c.name = v.category;

-- URLs de muestra, no fotografías verificadas ni descargas del backend.
INSERT dbo.VehicleImages (vehicleId, imageUrl, imageType, displayOrder)
SELECT id, CONCAT(N'https://placehold.co/1200x800/png?text=Tossi+Motors+', id), N'PHOTO', 0
FROM dbo.Vehicles;

INSERT dbo.BusinessInfo (id, businessName, description, address, phone, email, openingHours)
VALUES (1, N'Tossi Motors', N'Concesionaria de demostración del TPO. Información institucional ficticia.',
        N'Dirección de demostración 123, Argentina', N'0000000000', N'contacto@tossimotors.example',
        N'Lunes a viernes de 9 a 18 (horario de demostración)');

IF (SELECT COUNT(*) FROM dbo.Vehicles) < 20
   OR EXISTS (SELECT 1 FROM dbo.Vehicles v WHERE NOT EXISTS (SELECT 1 FROM dbo.VehicleImages i WHERE i.vehicleId = v.id))
    THROW 51002, 'La precarga no cumple cantidad o imagen obligatoria.', 1;
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
