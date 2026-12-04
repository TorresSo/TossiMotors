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

-- Descripciones comerciales ficticias para la presentación; no certifican historial de unidades reales.
-- Precios ficticios de referencia en pesos argentinos para la simulación.
INSERT dbo.Vehicles (categoryId, brand, model, version, year, [condition], price, description, fuelType, transmission, mileage)
SELECT c.id, v.brand, v.model, v.version, v.year, v.[condition], v.price,
       CONCAT(v.brand, N' ', v.model, N' ', v.version, N' ', v.year, N'. ',
              CASE WHEN v.[condition] = N'USED' THEN CONCAT(v.mileage, N' km. ', CASE WHEN v.mileage <= 30000 THEN N'Único dueño, uso particular y muy buen estado general. Interior cuidado y mantenimiento al día. ' ELSE N'Unidad de uso particular, bien cuidada y con mantenimiento al día. Una opción para disfrutar todos los días. ' END, N'Coordiná una visita para conocerla y consultar las condiciones de compra.')
                   ELSE N'0 km para estrenar. Conocé esta versión y elegí tu próximo vehículo con asesoramiento personalizado. Consultanos por disponibilidad y condiciones de entrega.' END),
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

-- Fotografías ilustrativas del modelo y año; fuentes en car-photo-manifest.json.
INSERT dbo.VehicleImages (vehicleId, imageUrl, imageType, displayOrder)
SELECT v.id, p.imageUrl, N'PHOTO', 0
FROM dbo.Vehicles AS v
JOIN (VALUES
    (N'Toyota', N'Yaris', N'https://tormonline.com.ar/contenido/vehiculos/toyota-yaris-hatchback-xs-mt-transparente.png'),
    (N'Peugeot', N'208', N'https://blog.olhonocarro.com.br/wp-content/uploads/2024/11/peugeot-208-active-1-0-mt-2025-frente.jpg'),
    (N'Volkswagen', N'Polo', N'https://production.autoforce.com/uploads/picture/image/267795371/main_webp_comprar-polo-track-2026_dbe6028a25.webp'),
    (N'Fiat', N'Argo', N'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/2023_Fiat_Argo_1.3_Drive_%28facelift%2C_Brazil%29.jpg/1280px-2023_Fiat_Argo_1.3_Drive_%28facelift%2C_Brazil%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (N'Chevrolet', N'Onix', N'https://www.autocerto.com/fotos/3484/2093016/3.jpg?u=20240926103518'),
    (N'Toyota', N'Corolla', N'https://www.deruedas.com.ar/images/autos/Toyota-Corolla-2026/635/635362_2_im.jpg?edit=4'),
    (N'Nissan', N'Versa', N'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Nissan_Versa_1.6_Advance_2024.jpg/1280px-Nissan_Versa_1.6_Advance_2024.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'),
    (N'Fiat', N'Cronos', N'https://fiatautodrive.com.ar/images/colores-cronos-drive-banchisa.png'),
    (N'Volkswagen', N'Virtus', N'https://s3.agsistema.net/5736/vehicles/2402536/photos/xRvEBfCHxSFYCVOzSsotOT3TzChhXZtI.jpg?partner=dealersites'),
    (N'Chevrolet', N'Cruze', N'https://www.deruedas.com.ar/images/autos/Chevrolet-Cruze-2022/735/735457_2_im.jpg?edit=6'),
    (N'Toyota', N'Corolla Cross', N'https://acroadtrip.blob.core.windows.net/catalogo-imagenes/l/RT_V_1ba953e0678a4be3a8f46b811f11cd06.webp'),
    (N'Volkswagen', N'T-Cross', N'https://s3.agsistema.net/5630/vehicles/2427078/photos/TJZLlA8NysgJNDjnOZTCNnAyN1Wqq2ZV.jpg?partner=dealersites'),
    (N'Jeep', N'Renegade', N'https://www.autocerto.com/fotos/5861/3865784/4_053016.jpg'),
    (N'Chevrolet', N'Tracker', N'https://www.peruautomotor.com/web/uploads/237-IMG_5915.jpg'),
    (N'Nissan', N'Kicks', N'https://images.autocloud.com.br/de5a18c0-4fd4-4d2f-aa53-65499cb8cf85/Veiculo/2ad6e102-2832-419e-93bf-d305f07e4b00.jpg'),
    (N'Toyota', N'Hilux', N'https://www.region20.com.ar/images/5/4/8/6/0/2/548602_1.jpg'),
    (N'Ford', N'Ranger', N'https://www.region20.com.ar/images/5/4/8/9/4/0/548940_3.jpg'),
    (N'Volkswagen', N'Amarok', N'https://http2.mlstatic.com/D_NQ_NP_855069-MLA107795778065_022026-O.webp'),
    (N'Nissan', N'Frontier', N'https://acroadtrip.blob.core.windows.net/publicaciones-imagenes/Large/nissan/frontier/mx/RT_PU_1ecaee2d3f0644d9b33ef5b8658cd3d3.webp'),
    (N'Chevrolet', N'S10', N'https://clasicdn.paraguay.com/pictures/2024/08/06/2451236/10197024L.webp')
) AS p(brand, model, imageUrl) ON p.brand = v.brand AND p.model = v.model;

INSERT dbo.BusinessInfo (id, businessName, description, address, phone, email, openingHours)
VALUES (1, N'Tossi Motors', N'Encontrá tu próximo auto con atención cercana y una selección de 0 km y usados. Visitá nuestro salón o escribinos para conocer cada unidad.',
        N'Av. Los Álamos 1840, Rosario, Santa Fe', N'+54 341 555-0148', N'consultas@tossimotors.com.ar',
        N'Lunes a viernes de 9:00 a 18:00 · Sábados de 9:00 a 13:00');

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
