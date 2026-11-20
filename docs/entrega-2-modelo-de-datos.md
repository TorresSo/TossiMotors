# Tossi Motors — modelo de datos implementado

El esquema físico está en `database/002-schema.sql`; `database/003-seed.sql` aporta 20 vehículos, 20 imágenes, cuatro categorías y un registro institucional. Los siete modelos Sequelize están en `backend/src/models/`. No se usa `sequelize.sync` para instalar ni alterar tablas. Los campos, tipos, nulabilidad, CHECK, índices y FK se comprueban contra el script SQL; `npm.cmd run test:sql` comparó 69 columnas en la base de ensayo.

```mermaid
erDiagram
  Users ||--o{ PasswordResetTokens : "userId (CASCADE)"
  Categories ||--o{ Vehicles : "categoryId (RESTRICT)"
  Vehicles ||--|{ VehicleImages : "vehicleId (CASCADE)"
  Vehicles |o--o{ Queries : "vehicleId (SET NULL)"
  BusinessInfo {
    int id PK "siempre 1"
    string businessName
    string description
    string address
    string phone
    string email
    string openingHours
    string whatsapp "opcional"
    string instagram "opcional"
  }
  Users {
    int id PK
    string email UK
    string passwordHash
    string role "ADMIN"
    int tokenVersion
  }
  Categories {
    int id PK
    string name UK
    boolean active
  }
  Vehicles {
    int id PK
    int categoryId FK
    string condition "ZERO_KM o USED"
    decimal price "12,2"
    boolean active
    boolean available
  }
  VehicleImages {
    int id PK
    int vehicleId FK
    string imageUrl "HTTPS"
    int displayOrder
  }
  Queries {
    int id PK
    int vehicleId FK "opcional"
    string status "PENDING, READ, ANSWERED"
  }
  PasswordResetTokens {
    int id PK
    int userId FK
    string tokenHash UK
    datetime expiresAt
  }
```

| Tabla | Columnas físicas principales | Relaciones y reglas |
|---|---|---|
| `Users` | `id`, `name`, `surname`, `email`, `phone`, `passwordHash`, `role`, `active`, `tokenVersion`, `createdAt`, `updatedAt` | Correo único, normalizado; rol `ADMIN`; hash bcrypt, nunca contraseña en texto. |
| `Categories` | `id`, `name`, `description`, `active`, `createdAt`, `updatedAt` | Nombre único; una categoría con vehículos no se borra. |
| `Vehicles` | `id`, `categoryId`, `brand`, `model`, `version`, `year`, `condition`, `price`, `description`, `fuelType`, `transmission`, `mileage`, `active`, `available`, `featured`, `createdAt`, `updatedAt` | `categoryId` obligatorio; nombre público derivado de marca/modelo/versión; `active` y `available` independientes. `price` es `DECIMAL(12,2)`. |
| `VehicleImages` | `id`, `vehicleId`, `imageUrl`, `imageType`, `displayOrder`, `createdAt`, `updatedAt` | FK con CASCADE; URL HTTPS; orden único por vehículo; orden 0 es principal. |
| `Queries` | `id`, `vehicleId`, `name`, `email`, `phone`, `subject`, `message`, `status`, `createdAt`, `updatedAt` | `vehicleId` opcional, queda NULL al borrar vehículo; estado inicial `PENDING`. |
| `BusinessInfo` | `id`, `businessName`, `description`, `address`, `phone`, `email`, `openingHours`, `whatsapp`, `instagram`, `createdAt`, `updatedAt` | Único registro permitido con `id=1`; WhatsApp e Instagram opcionales. |
| `PasswordResetTokens` | `id`, `userId`, `tokenHash`, `createdAt`, `expiresAt`, `usedAt`, `revokedAt` | FK a Users con CASCADE; hash único; un token pendiente por usuario. |

Las FK reales son `Vehicles.categoryId → Categories.id`, `VehicleImages.vehicleId → Vehicles.id`, `Queries.vehicleId → Vehicles.id` y `PasswordResetTokens.userId → Users.id`. Las siete tablas se crean juntas en transacción. Para límites de cada `NVARCHAR`, valores predeterminados y restricciones completas, consultar el script `database/002-schema.sql` y `docs/data-model.md` del repositorio de trabajo.
