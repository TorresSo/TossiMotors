-- Revisión integral: ejecutar en SSMS/sqlcmd sobre la base de demostración seleccionada.
-- Sólo lectura. Copiar IDs reales retornados por Postman; no asumir valores identity.
-- NULL permite listar consultas; para demostrar eliminación usar el queryId concreto.
DECLARE @queryId INT = NULL;
DECLARE @vehicleId INT = NULL;
DECLARE @status NVARCHAR(10) = NULL; -- NULL, PENDING, READ o ANSWERED.
DECLARE @userId INT = NULL;
DECLARE @categoryId INT = NULL;
DECLARE @active BIT = NULL;
DECLARE @publicOnly BIT = 0;
DECLARE @q NVARCHAR(200) = NULL;

-- S1: administrador registrado y perfil actualizado; sin hashes ni secretos.
-- Usar @userId retornado por registro/perfil. Repetir tras logout para ver tokenVersion.
SELECT id, name, surname, email, phone, role, active, tokenVersion, createdAt, updatedAt
FROM dbo.Users WHERE (@userId IS NULL OR id = @userId) ORDER BY id;

-- S2: categoría temporal creada/editada; tras borrarla, cero filas por su ID.
SELECT id, name, description, active, createdAt, updatedAt
FROM dbo.Categories
WHERE (@categoryId IS NULL OR id = @categoryId)
  AND (@active IS NULL OR active = @active)
ORDER BY id;

-- S3: publicación y relación con categoría, precio, disponibilidad y activación.
-- @publicOnly=1 reproduce visibilidad pública, sin ocultar available=0.
SELECT v.id, CONCAT(v.brand, N' ', v.model, CASE WHEN v.version IS NULL THEN N'' ELSE N' ' + v.version END) AS name,
       v.categoryId, c.name AS categoryName, c.active AS categoryActive,
       v.brand, v.model, v.version, v.year, v.[condition], v.price, v.description,
       v.fuelType, v.transmission, v.mileage, v.active, v.available, v.createdAt, v.updatedAt
FROM dbo.Vehicles AS v JOIN dbo.Categories AS c ON c.id = v.categoryId
WHERE (@vehicleId IS NULL OR v.id = @vehicleId)
  AND (@categoryId IS NULL OR v.categoryId = @categoryId)
  AND (@publicOnly = 0 OR (v.active = 1 AND c.active = 1))
  AND (@q IS NULL OR CHARINDEX(@q, CONCAT(v.brand, N' ', v.model, CASE WHEN v.version IS NULL THEN N'' ELSE N' ' + v.version END)) > 0
       OR CHARINDEX(@q, v.brand) > 0 OR CHARINDEX(@q, v.model) > 0
       OR CHARINDEX(@q, v.version) > 0 OR CHARINDEX(@q, v.description) > 0)
ORDER BY v.id;

-- S4: galería, orden y principal; después de borrar vehículo, cero filas para su ID.
SELECT id, vehicleId, imageUrl, imageType, displayOrder,
       CAST(CASE WHEN displayOrder = 0 THEN 1 ELSE 0 END AS BIT) AS isPrimary, createdAt, updatedAt
FROM dbo.VehicleImages
WHERE (@vehicleId IS NULL OR vehicleId = @vehicleId)
ORDER BY vehicleId, displayOrder;

-- S5: consulta creada, estado inicial y cambios READ/ANSWERED.
-- Repetir antes/después de HTTP. Un GET no altera status ni updatedAt.
-- Tras eliminar la consulta, el mismo SELECT por queryId debe devolver cero filas.
SELECT id, vehicleId, name, email, phone, subject, message,
       status, createdAt, updatedAt
FROM dbo.Queries
WHERE (@queryId IS NULL OR id = @queryId)
  AND (@status IS NULL OR status = @status)
ORDER BY createdAt DESC, id DESC;

-- Vínculo opcional: después de borrar un vehículo TEMPORAL mediante la API,
-- la consulta debe permanecer y ambos IDs del vínculo deben ser NULL.
-- Mantener @queryId y @status=NULL para ver la misma consulta tras desvincularla.
SELECT q.id, q.vehicleId, v.id AS existingVehicleId,
       v.brand, v.model, q.subject, q.message, q.status, q.createdAt, q.updatedAt
FROM dbo.Queries AS q
LEFT JOIN dbo.Vehicles AS v ON v.id = q.vehicleId
WHERE q.id = @queryId;

-- Consultas vinculadas al vehículo antes de su eliminación (luego, cero filas).
SELECT id, vehicleId, subject, status, createdAt, updatedAt
FROM dbo.Queries
WHERE vehicleId = @vehicleId
ORDER BY createdAt DESC, id DESC;

-- Conteo por ID: 1 antes de eliminar la consulta; 0 después.
SELECT COUNT(*) AS queryCount FROM dbo.Queries WHERE id = @queryId;

-- S6: institucional. Comparar campos y updatedAt antes/después de POST/PATCH.
-- En PATCH, id y createdAt se conservan. Repetir después de reiniciar el backend.
SELECT id, businessName, description, address, phone, email,
       whatsapp, instagram, openingHours, createdAt, updatedAt
FROM dbo.BusinessInfo
WHERE id = 1;

-- Debe devolver 0 antes de la creación o 1 después; nunca más de 1.
SELECT COUNT(*) AS businessInfoCount FROM dbo.BusinessInfo;

-- Debe devolver cero filas: evidencia complementaria al CHECK id=1 y a la PK.
SELECT id FROM dbo.BusinessInfo WHERE id <> 1;

-- S7: ciclo de recuperación; nunca seleccionar el contenido del token.
SELECT id, userId, createdAt, expiresAt, usedAt, revokedAt,
       CASE WHEN usedAt IS NOT NULL THEN 'USED' WHEN revokedAt IS NOT NULL THEN 'REVOKED'
            WHEN expiresAt <= SYSDATETIMEOFFSET() THEN 'EXPIRED' ELSE 'PENDING' END AS verificationState
FROM dbo.PasswordResetTokens WHERE userId = @userId ORDER BY id DESC;

-- S8: cantidad total y precargas identificables por el texto sintético del seed.
SELECT COUNT(*) AS vehicleCount,
       SUM(CASE WHEN description LIKE N'Unidad de demostración:%' THEN 1 ELSE 0 END) AS seededVehicleCount
FROM dbo.Vehicles;
SELECT COUNT(*) AS vehiclesWithoutImage FROM dbo.Vehicles AS v
WHERE NOT EXISTS (SELECT 1 FROM dbo.VehicleImages AS i WHERE i.vehicleId = v.id);
SELECT COUNT(*) AS vehiclesWithoutPrimary FROM dbo.Vehicles AS v
WHERE NOT EXISTS (SELECT 1 FROM dbo.VehicleImages AS i WHERE i.vehicleId = v.id AND i.displayOrder = 0);
SELECT COUNT(*) AS vehiclesWithoutCategory FROM dbo.Vehicles AS v
LEFT JOIN dbo.Categories AS c ON c.id = v.categoryId WHERE c.id IS NULL;
SELECT COUNT(*) AS queriesWithBrokenReference FROM dbo.Queries AS q
LEFT JOIN dbo.Vehicles AS v ON v.id = q.vehicleId WHERE q.vehicleId IS NOT NULL AND v.id IS NULL;
