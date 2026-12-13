# Catalogo de Muestras Planetarias

Servidor desarrollado con **NestJS** para una base cientifica de exploracion planetaria. Permite catalogar muestras geologicas y anomalias biologicas halladas en distintos sectores de un planeta, y las expone mediante una **API REST**, una **API GraphQL** y una **interfaz web**.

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
10. [Arquitectura y estructura del proyecto](#arquitectura-y-estructura-del-proyecto)
11. [GitFlow](#gitflow)
12. [Equipo](#equipo)

## Requisitos

- [Node.js](https://nodejs.org/) (version LTS actual) y npm
- [Git](https://git-scm.com/)

## Instalacion y ejecucion

1. Clonar el repositorio e instalar las dependencias:

   ```bash
   git clone https://github.com/apaguilar25/catalogo-muestras-planetarias.git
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

   # modo produccion (requiere compilar antes con npm run build)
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
| API GraphQL | http://localhost:3000/graphql |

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

| Codigo | Cuando ocurre | Ejemplo de respuesta |
|---|---|---|
| `400 Bad Request` | Datos invalidos | `{"message":["status must be one of the following values: Quarantined, Scanning, Cataloged, Decommissioned"],"error":"Bad Request","statusCode":400}` |
| `400 Bad Request` | Campo no permitido | `{"message":["property hack should not exist"],"error":"Bad Request","statusCode":400}` |
| `404 Not Found` | El id no existe | `{"message":"No existe la muestra con id nope","error":"Not Found","statusCode":404}` |

## Documentacion con Swagger

La API REST esta documentada con **Swagger (OpenAPI)** y se puede probar directamente desde el navegador:

- Interfaz interactiva: http://localhost:3000/api/docs
- Documento OpenAPI en JSON: http://localhost:3000/api/docs-json

Desde la interfaz se puede abrir cada ruta, ver el esquema de entrada y salida (con los valores permitidos de cada enum y un ejemplo ya cargado) y ejecutar peticiones reales con el boton **Try it out**.

## API GraphQL

_Seccion pendiente: la completa el integrante B (endpoint, queries, mutations, tipos y ejemplos)._

## Interfaz web

_Seccion pendiente: la completa el integrante C (como usar la interfaz y que APIs consume)._

## AOP y logs

_Seccion pendiente: la completa el integrante C (aspectos implementados: interceptor de logs y filtro de excepciones, y formato de los logs)._

## Arquitectura y estructura del proyecto

El servidor separa responsabilidades en capas. Cada capa solo conoce a la que tiene debajo:

```
Peticion HTTP --> Controller / Resolver --> Service --> Repository --> datos en memoria
```

| Capa | Responsabilidad |
|---|---|
| **Controller** (REST) / **Resolver** (GraphQL) | Recibe la peticion, asocia ruta y verbo con una operacion y define el codigo de estado. No contiene logica de negocio |
| **DTO** | Describe y valida los datos que llegan en una peticion. No tiene logica |
| **Service** | Logica de negocio (generar el id, convertir fechas, lanzar `404` si la muestra no existe). Lo comparten REST y GraphQL |
| **Repository** (DAO) | Unica capa que toca los datos. Hoy es un arreglo en memoria; podria cambiarse por una base de datos sin modificar las demas capas |

Las preocupaciones transversales (validacion, logs, manejo de errores, documentacion) se implementan como **aspectos** que decoran a los controllers y resolvers sin mezclarse con la logica de negocio.

```
src/
├── main.ts                      Arranque: prefijo /api, ValidationPipe, Swagger y puerto
├── app.module.ts                Modulo raiz (carga el .env y los demas modulos)
├── common/                      Aspectos transversales (interceptor de logs, filtro de excepciones)
└── samples/
    ├── enums/                   Estado, propiedades y sector
    ├── entities/                Forma de una muestra (entity)
    ├── dto/                     Datos de entrada para crear y editar
    ├── samples.repository.ts    Acceso a los datos (DAO en memoria)
    ├── samples.service.ts       Logica de negocio
    ├── samples.controller.ts    API REST
    ├── samples.resolver.ts      API GraphQL
    └── samples.module.ts        Une las piezas del modulo
public/                          Interfaz web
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

Reglas del equipo:

- Nadie hace commits directos en `main` ni en `develop`.
- Las ramas `feature/*` se fusionan en `develop` con `--no-ff` para conservar la historia de cada rama.
- Mensajes de commit con prefijo: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- `.env` y `node_modules` nunca se suben al repositorio.

## Equipo

- Integrantes: _Andrea Aguilar_
               _Joan Briceño_ 
               _Miguel Veliz_ 