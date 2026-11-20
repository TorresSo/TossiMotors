-- Ejecutar con sqlcmd -b o en SSMS. No elimina ni reemplaza bases existentes.
USE [master];
GO
IF DB_ID(N'TossiMotors') IS NULL
    EXEC(N'CREATE DATABASE [TossiMotors] COLLATE Latin1_General_100_CI_AS');
GO
