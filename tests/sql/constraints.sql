-- Ejecutar sólo contra una base separada de pruebas ya autorizada.
-- Todas las escrituras se revierten. Los contadores IDENTITY pueden avanzar.
SET NOCOUNT ON;
SET XACT_ABORT OFF;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
GO
CREATE PROCEDURE #ExpectConstraint @statement NVARCHAR(MAX), @expected INT
AS
BEGIN
    DECLARE @caught BIT = 0;
    BEGIN TRY
        EXEC sys.sp_executesql @statement;
    END TRY
    BEGIN CATCH
        IF ERROR_NUMBER() <> @expected THROW;
        SET @caught = 1;
    END CATCH;
    IF @caught = 0 THROW 51100, 'Una restriccion esperada no rechazo la escritura.', 1;
END;
GO
BEGIN TRY
-- La guarda comparte el lote de las escrituras: SSMS tampoco podrá continuar
-- en la base principal después de un error de un lote anterior.
IF DB_NAME() NOT LIKE N'TossiMotors[_]%test'
   OR DB_NAME() COLLATE Latin1_General_100_BIN2 LIKE N'%[^A-Za-z0-9_]%'
    THROW 51108, 'Usar una base separada TossiMotors_*test ya autorizada y precargada. No se modificaron datos.', 1;
BEGIN TRANSACTION;
IF (SELECT COUNT(*) FROM dbo.Vehicles) < 20
    THROW 51101, 'Faltan veinte vehiculos.', 1;
IF EXISTS (SELECT 1 FROM dbo.Vehicles v WHERE NOT EXISTS (SELECT 1 FROM dbo.VehicleImages i WHERE i.vehicleId=v.id))
    THROW 51102, 'Hay vehiculos sin imagen.', 1;
IF (SELECT COUNT(*) FROM dbo.BusinessInfo) <> 1
    THROW 51103, 'Falta institucional unico.', 1;

EXEC #ExpectConstraint N'INSERT dbo.Categories(name) SELECT UPPER(name) FROM dbo.Categories WHERE id=(SELECT MIN(id) FROM dbo.Categories)', 2627;
EXEC #ExpectConstraint N'UPDATE dbo.Vehicles SET price=-1 WHERE id=(SELECT MIN(id) FROM dbo.Vehicles)', 547;
EXEC #ExpectConstraint N'UPDATE dbo.Vehicles SET mileage=-1 WHERE id=(SELECT MIN(id) FROM dbo.Vehicles)', 547;
EXEC #ExpectConstraint N'UPDATE dbo.Vehicles SET [condition]=N''NEW'' WHERE id=(SELECT MIN(id) FROM dbo.Vehicles)', 547;
EXEC #ExpectConstraint N'UPDATE dbo.Vehicles SET [condition]=N''used'' WHERE id=(SELECT MIN(id) FROM dbo.Vehicles)', 547;
EXEC #ExpectConstraint N'DELETE dbo.Categories WHERE id=(SELECT categoryId FROM dbo.Vehicles WHERE id=(SELECT MIN(id) FROM dbo.Vehicles))', 547;
EXEC #ExpectConstraint N'UPDATE dbo.BusinessInfo SET id=2 WHERE id=1', 547;
EXEC #ExpectConstraint N'INSERT dbo.VehicleImages(vehicleId,imageUrl,displayOrder) SELECT vehicleId,imageUrl,displayOrder FROM dbo.VehicleImages WHERE id=(SELECT MIN(id) FROM dbo.VehicleImages)', 2627;

DECLARE @suffix NVARCHAR(36) = LOWER(CONVERT(NVARCHAR(36),NEWID()));
INSERT dbo.Users(name,surname,email,phone,passwordHash)
VALUES (N'Prueba',N'Temporal',CONCAT(@suffix,N'@example.test'),N'000',N'hash-sintetico-no-autenticable');
DECLARE @userId INT = SCOPE_IDENTITY();
EXEC #ExpectConstraint N'INSERT dbo.Users(name,surname,email,phone,passwordHash) SELECT name,surname,email,phone,passwordHash FROM dbo.Users WHERE id=(SELECT MAX(id) FROM dbo.Users)', 2627;
DECLARE @created DATETIMEOFFSET(3) = TODATETIMEOFFSET(SYSUTCDATETIME(),'+00:00');
INSERT dbo.PasswordResetTokens(userId,tokenHash,createdAt,expiresAt)
VALUES(@userId,REPLICATE('a',64),@created,DATEADD(MINUTE,20,@created));
EXEC #ExpectConstraint N'INSERT dbo.PasswordResetTokens(userId,tokenHash,createdAt,expiresAt) SELECT userId,REPLICATE(''b'',64),createdAt,expiresAt FROM dbo.PasswordResetTokens WHERE id=(SELECT MAX(id) FROM dbo.PasswordResetTokens)', 2601;
EXEC #ExpectConstraint N'UPDATE dbo.PasswordResetTokens SET expiresAt=createdAt WHERE id=(SELECT MAX(id) FROM dbo.PasswordResetTokens)', 547;
DELETE dbo.Users WHERE id=@userId;
IF EXISTS(SELECT 1 FROM dbo.PasswordResetTokens WHERE userId=@userId)
    THROW 51104, 'Fallo CASCADE de tokens.', 1;

DECLARE @categoryId INT = (SELECT MIN(id) FROM dbo.Categories);
INSERT dbo.Vehicles(categoryId,brand,model,year,[condition],price,description,fuelType,transmission)
VALUES(@categoryId,N'Test',N'Temporal',2026,N'ZERO_KM',9999999999.99,N'Test',N'Nafta',N'Manual');
DECLARE @vehicleId INT=SCOPE_IDENTITY();
IF (SELECT price FROM dbo.Vehicles WHERE id=@vehicleId) <> CAST(9999999999.99 AS DECIMAL(12,2))
    THROW 51105, 'Precision decimal alterada.', 1;
INSERT dbo.VehicleImages(vehicleId,imageUrl) VALUES(@vehicleId,N'https://example.test/test.png');
INSERT dbo.Queries(vehicleId,name,email,subject,message)
VALUES(@vehicleId,N'Test',N'test@example.test',N'Test',N'Mensaje conservado');
DECLARE @queryId INT=SCOPE_IDENTITY();
EXEC #ExpectConstraint N'UPDATE dbo.Queries SET status=N''OTHER'' WHERE id=(SELECT MAX(id) FROM dbo.Queries)', 547;
UPDATE dbo.Queries SET status=N'READ' WHERE id=@queryId;
UPDATE dbo.Queries SET status=N'ANSWERED' WHERE id=@queryId;
DELETE dbo.Vehicles WHERE id=@vehicleId;
IF EXISTS(SELECT 1 FROM dbo.VehicleImages WHERE vehicleId=@vehicleId)
    THROW 51106, 'Fallo CASCADE de imagenes.', 1;
IF NOT EXISTS(SELECT 1 FROM dbo.Queries WHERE id=@queryId AND vehicleId IS NULL AND message=N'Mensaje conservado' AND status=N'ANSWERED')
    THROW 51107, 'Fallo SET NULL o conservacion de consulta.', 1;
ROLLBACK TRANSACTION;
PRINT 'PASS: precarga, 12 rechazos de restricciones, cascadas, SET NULL, estados, decimal y rollback.';
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
