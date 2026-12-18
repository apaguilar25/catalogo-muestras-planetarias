# Catalogo de Muestras Planetarias

Servidor desarrollado con **NestJS** para una base cientifica de exploracion planetaria. Permite catalogar muestras geologicas y anomalias biologicas halladas en distintos sectores de un planeta, y las expone mediante una **API REST**, una **API GraphQL** y una **interfaz web** que consume ambas.

## Contenido

1. [Requisitos](#requisitos)
2. [Instalacion y ejecucion](#instalacion-y-ejecucion)
3. [URLs del servidor](#urls-del-servidor)
4. [Modelo de datos](#modelo-de-datos)
5. [API REST](#api-rest)
6. [Documentacion con Swagger](#documentacion-con-swagger)
7. [API GraphQL](#api-graphql)
8. [Interfaz web](#interfaz-web)
9. [AOP y logs](#aop-y-logs)
10. [Pruebas unitarias](#pruebas-unitarias)
11. [Arquitectura y estructura del proyecto](#arquitectura-y-estructura-del-proyecto)
12. [GitFlow](#gitflow)
13. [Equipo](#equipo)

## Requisitos

- [Node.js](https://nodejs.org/) **24.9 o superior** (necesario para ejecutar las pruebas con Jest) y npm
- [Git](https://git-scm.com/)

## Instalacion y ejecucion

1. Clonar el repositorio e instalar las dependencias:

   ```bash
   git clone <URL-DEL-REPOSITORIO>
   cd catalogo-muestras-planetarias
   npm install
   ```

2. Crear el archivo de variables de entorno a partir del ejemplo:

   ```bash
   # Windows (CMD o PowerShell)
   copy .env.example .env

   # Linux o macOS
   cp .env.example .env
   ```

3. Iniciar el servidor:

   ```bash
   # modo desarrollo (se reinicia al guardar cambios)
   npm run start:dev

   # modo normal
   npm run start

   # modo produccion (requiere compilar antes)
   npm run build
   npm run start:prod
   ```

### Variables de entorno

| Variable | Descripcion | Ejemplo |
|---|---|---|
| `PORT` | Puerto en el que escucha el servidor | `3000` |

El archivo `.env` **no se sube al repositorio** (esta en el `.gitignore`); solo se incluye `.env.example` como plantilla. Si falta `PORT`, el servidor no arranca y muestra un error claro.

## URLs del servidor

Con el servidor corriendo en el puerto 3000:

| Recurso | URL |
|---|---|
| Interfaz web | http://localhost:3000/ |
| API REST | http://localhost:3000/api/samples |
| Documentacion Swagger | http://localhost:3000/api/docs |
| Documentacion Swagger (JSON) | http://localhost:3000/api/docs-json |
| API GraphQL (Apollo Sandbox) | http://localhost:3000/graphql |

## Modelo de datos

Cada **muestra** tiene los siguientes campos:

| Campo | Tipo | Descripcion |
|---|---|---|
| `id` | texto | Identificador unico. Lo genera el servidor al crear la muestra |
| `title` | texto | Titulo de la muestra |
| `description` | texto | Descripcion de la muestra |
| `status` | enum | Estado actual: `Quarantined`, `Scanning`, `Cataloged`, `Decommissioned` |
| `properties` | arreglo de enum | Propiedades detectadas (sin repetir): `Radioactive`, `Organic`, `Crystalline`, `Volatile` |
| `collectionDate` | fecha | Fecha de recoleccion (formato ISO 8601) |
| `sector` | enum | Sector o bioma de exploracion: `Cráter Norte`, `Subsuelo Alpha`, `Zona Abisal` |

Los datos se guardan **en memoria**: el servidor arranca con 3 muestras de ejemplo y los cambios se pierden al reiniciarlo.

## API REST

Prefijo de todas las rutas: `/api`. Recurso: `samples`.

| Metodo | Ruta | Descripcion | Codigo de exito |
|---|---|---|---|
| `GET` | `/api/samples` | Lista todas las muestras | 200 |
| `GET` | `/api/samples/:id` | Obtiene una muestra por su id | 200 |
| `POST` | `/api/samples` | Crea una muestra nueva | 201 |
| `PUT` | `/api/samples/:id` | Actualiza una muestra enviando **todos** sus campos | 200 |
| `PATCH` | `/api/samples/:id` | Modifica **solo** los campos enviados | 200 |
| `DELETE` | `/api/samples/:id` | Elimina una muestra | 204 (sin contenido) |

### Crear una muestra (POST)

Cuerpo de la peticion (todos los campos son obligatorios; el `id` no se envia):

```json
{
  "title": "Hongo bioluminiscente",
  "description": "Organismo que emite luz y reacciona al calor.",
  "status": "Scanning",
  "properties": ["Organic", "Volatile"],
  "collectionDate": "2026-12-01T00:00:00Z",
  "sector": "Zona Abisal"
}
```

Respuesta `201 Created`:

```json
{
  "id": "c141e052-63fd-4d6c-afdf-4af407fe6f00",
  "title": "Hongo bioluminiscente",
  "description": "Organismo que emite luz y reacciona al calor.",
  "status": "Scanning",
  "properties": ["Organic", "Volatile"],
  "collectionDate": "2026-12-01T00:00:00.000Z",
  "sector": "Zona Abisal"
}
```

### Modificar parcialmente (PATCH)

Se envian solo los campos que cambian; el resto se conserva:

```json
{ "status": "Cataloged" }
```

### PUT y PATCH

Ambos actualizan una muestra existente. La diferencia esta en la validacion: `PUT` exige todos los campos de la muestra (equivale a reemplazar sus datos editables), mientras que `PATCH` acepta cualquier subconjunto de campos. En ambos casos el `id` se conserva.

### Validaciones y errores

Antes de llegar al controller, cada peticion se valida contra su DTO. Se rechazan valores fuera de los enums, campos faltantes, propiedades repetidas, fechas invalidas y **campos que el modelo no declara**.

Todos los errores de la API REST tienen el mismo formato (lo garantiza el filtro de excepciones global):

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "No existe la muestra con id nope",
  "path": "/api/samples/nope",
  "timestamp": "2026-12-17T15:04:05.123Z"
}
```

| Codigo | Cuando ocurre | `message` de ejemplo |
|---|---|---|
| `400 Bad Request` | Datos invalidos (`message` es un arreglo con cada error) | `["status must be one of the following values: Quarantined, Scanning, Cataloged, Decommissioned"]` |
| `400 Bad Request` | Campo no permitido | `["property hack should not exist"]` |
| `404 Not Found` | El id no existe | `"No existe la muestra con id nope"` |
| `500 Internal Server Error` | Error no controlado | `"Error interno del servidor"` |

## Documentacion con Swagger

La API REST esta documentada con **Swagger (OpenAPI)** y se puede probar directamente desde el navegador:

- Interfaz interactiva: http://localhost:3000/api/docs
- Documento OpenAPI en JSON: http://localhost:3000/api/docs-json

Desde la interfaz se puede abrir cada ruta, ver el esquema de entrada y salida (con los valores permitidos de cada enum y un ejemplo ya cargado) y ejecutar peticiones reales con el boton **Try it out**.

## API GraphQL

Endpoint unico: `POST /graphql`. El esquema se genera en modo **code-first** a partir de las clases del proyecto y se puede explorar y probar con **Apollo Sandbox** abriendo http://localhost:3000/graphql en el navegador. Reutiliza el mismo service que la API REST, por lo que las reglas de negocio son identicas.

> **Importante:** en GraphQL los valores de los enums se escriben con el **nombre de la constante** (`CATALOGED`), no con el texto que usa REST (`"Cataloged"`).

| Enum | Valores en GraphQL |
|---|---|
| `SampleStatus` | `QUARANTINED`, `SCANNING`, `CATALOGED`, `DECOMMISSIONED` |
| `SampleProperty` | `RADIOACTIVE`, `ORGANIC`, `CRYSTALLINE`, `VOLATILE` |
| `SampleSector` | `NORTH_CRATER`, `ALPHA_SUBSOIL`, `ABYSSAL_ZONE` |

### Queries

| Query | Descripcion |
|---|---|
| `samples` | Lista todas las muestras |
| `sample(id: ID!)` | Obtiene una muestra por su id (error si no existe) |

```graphql
query {
  samples {
    id
    title
    status
    sector
    properties
    collectionDate
  }
}
```

### Mutations

| Mutation | Descripcion |
|---|---|
| `createSample(input: CreateSampleInput!)` | Crea una muestra (todos los campos obligatorios) |
| `updateSample(id: ID!, input: UpdateSampleInput!)` | Modifica **parcialmente** una muestra (solo los campos enviados) |
| `deleteSample(id: ID!)` | Elimina una muestra y devuelve `true` |

```graphql
mutation {
  createSample(
    input: {
      title: "Hongo bioluminiscente"
      description: "Organismo que emite luz y reacciona al calor."
      status: SCANNING
      properties: [ORGANIC, VOLATILE]
      collectionDate: "2026-12-01T00:00:00Z"
      sector: ABYSSAL_ZONE
    }
  ) {
    id
    title
    status
  }
}
```

```graphql
mutation {
  updateSample(id: "sample-001", input: { status: DECOMMISSIONED }) {
    id
    status
  }
}
```

Los datos de entrada se validan con las mismas reglas que en REST. Los errores llegan en el campo `errors` de la respuesta de GraphQL.

## Interfaz web

La interfaz esta disponible en http://localhost:3000/ y es una pagina estatica (HTML, CSS y JavaScript en la carpeta `public/`) servida por el mismo servidor. Es responsiva y permite:

- **Elegir el protocolo** con el selector superior: todas las operaciones se pueden hacer indistintamente contra la **API REST** o contra la **API GraphQL**.
- **Registrar** una muestra con el formulario (titulo hasta 80 caracteres, descripcion hasta 300, estado, sector, fecha y propiedades).
- **Listar** las muestras en tarjetas y **recargar** la lista.
- **Buscar por ID** y **filtrar** por estado y por sector.
- **Editar** una muestra desde su tarjeta.
- **Eliminar** una muestra, con una ventana de confirmacion antes de borrar.

La interaccion se maneja con eventos del navegador (`submit`, `click`, `change`) y las llamadas al servidor se hacen con `fetch` y `async/await`.

## AOP y logs

Las preocupaciones transversales se implementan como **aspectos** que decoran a los controllers y resolvers sin mezclarse con la logica de negocio. Se registran de forma global en `main.ts`:

| Aspecto | Archivo | Responsabilidad |
|---|---|---|
| **Pipe** de validacion | `main.ts` (`ValidationPipe`) | Valida cada peticion contra su DTO; elimina o rechaza campos no declarados |
| **Interceptor** de logs | `src/common/interceptors/logging.interceptor.ts` | Mide el tiempo de cada operacion y registra metodo, ruta y resultado. Funciona en REST y en GraphQL (usa `GqlExecutionContext`) |
| **Filtro** de excepciones | `src/common/filters/http-exception.filter.ts` | Registra los errores y devuelve una respuesta uniforme en REST; en GraphQL registra el error antes de que Apollo lo formatee |
| **Documentacion** (Swagger) | decoradores `@Api...` | Describe la API de forma declarativa, sin cambiar su comportamiento |

### Niveles de log

El servidor usa el `Logger` de NestJS. Cada linea indica el nivel, el componente que la emite y el mensaje:

| Nivel | Cuando se usa |
|---|---|
| `LOG` | Operaciones exitosas |
| `WARN` | Errores del cliente (4xx): datos invalidos, muestra inexistente |
| `ERROR` | Errores del servidor (5xx), con su stack trace |

Ejemplo de salida:

```
LOG  [SamplesService]       Consulta de muestras: 3 registros
LOG  [LoggingInterceptor]   GET /api/samples -> 200 OK (1ms)
WARN [SamplesService]       Muestra no encontrada: nope
WARN [LoggingInterceptor]   GET /api/samples/nope -> 404 ERROR (0ms)
WARN [HttpExceptionFilter]  GET /api/samples/nope [404] - No existe la muestra con id nope
LOG  [LoggingInterceptor]   GRAPHQL MUTATION createSample -> OK (1ms)
WARN [HttpExceptionFilter]  GRAPHQL MUTATION createSample [400] - collectionDate must be a valid ISO 8601 date string
```

El service tambien registra los eventos de negocio (muestra creada, actualizada o eliminada).

## Pruebas unitarias

Las pruebas usan **Jest** y estan junto al codigo que prueban (archivos `*.spec.ts`):

| Archivo | Que prueba |
|---|---|
| `samples.repository.spec.ts` | Acceso a datos con el repository real (buscar, crear, editar y borrar sin afectar las demas muestras) |
| `samples.service.spec.ts` | Logica de negocio con un repository simulado (mock): generacion de id, conversion de fecha y errores `404` |
| `samples.resolver.spec.ts` | Resolver GraphQL con un service simulado |

```bash
# ejecutar las pruebas
npm test

# ver la cobertura
npm run test:cov
```

Requiere Node.js 24.9 o superior.

## Arquitectura y estructura del proyecto

El servidor separa responsabilidades en capas. Cada capa solo conoce a la que tiene debajo:

```
Peticion HTTP --> Controller (REST) / Resolver (GraphQL) --> Service --> Repository --> datos en memoria
```

| Capa | Responsabilidad |
|---|---|
| **Controller** (REST) / **Resolver** (GraphQL) | Recibe la peticion, asocia ruta u operacion con una funcion del service y define el codigo de estado. No contiene logica de negocio |
| **DTO / Input** | Describe y valida los datos que llegan en una peticion (DTO para REST, Input para GraphQL). No tiene logica |
| **Service** | Logica de negocio (generar el id, convertir fechas, lanzar `404` si la muestra no existe). Lo comparten REST y GraphQL |
| **Repository** (DAO) | Unica capa que toca los datos. Hoy es un arreglo en memoria; podria cambiarse por una base de datos sin modificar las demas capas |

```
src/
├── main.ts                          Arranque: prefijo /api, pipe, interceptor, filtro, Swagger y puerto
├── app.module.ts                    Modulo raiz (.env, archivos estaticos y GraphQL)
├── common/
│   ├── interceptors/                Interceptor de logs (AOP)
│   └── filters/                     Filtro de excepciones (AOP)
└── samples/
    ├── enums/                       Estado, propiedades y sector
    ├── entities/                    Forma de una muestra (entity, tambien tipo GraphQL)
    ├── dto/                         DTOs de REST e Inputs de GraphQL
    ├── samples.repository.ts        Acceso a los datos (DAO en memoria)
    ├── samples.service.ts           Logica de negocio
    ├── samples.controller.ts        API REST
    ├── samples.resolver.ts          API GraphQL
    ├── samples.module.ts            Une las piezas del modulo
    └── *.spec.ts                    Pruebas unitarias
public/                              Interfaz web (index.html, styles.css, app.js)
```

## GitFlow

El repositorio sigue el flujo **GitFlow**:

| Rama | Uso |
|---|---|
| `main` | Version entregable. Solo recibe merges desde `release/*` |
| `develop` | Rama de integracion: aqui se junta todo lo terminado |
| `feature/*` | Una rama por tarea, creada desde `develop` y fusionada de vuelta en `develop` |
| `release/*` | Preparacion de la entrega (correcciones, documentacion), fusionada en `main` y `develop` |
| `hotfix/*` | Arreglos urgentes sobre `main` |

## Equipo

- Andrea Aguilar
- Joan Briceño
- Miguel Veliz