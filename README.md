# Connet with gitlab

This project aims to use NestJS to execute a push to a GitLab repository.

Este proyecto tiene como objetivo usar nestjs para ejecutar un push en un repositorio de gitlab

## Intalar y ejecutar

1. Ir a la carpeta del projecto

```
cd project
```

2. Instalar paquetes

```
npm i
```

3. Ejecutar

```
npm run start
```

## Requerimientos

1. Tener un repositorio git
2. Crear y copiar el valor de un token de `Gitlab` con permisos para realizar acciones sobre el repositorio del punto anterior(tu_token_de_acceso_personal)
3. Crear un archivo `.env`, dentro de la carpeta `project`, y configurar la variable de entorno de `Gitlab`
```
GITLAB_ACCESS_TOKEN=tu_token_de_acceso_personal
```

## Pruebas

Para realizar pruebas se creo un archivo `src/gitlab/client.http` que hace uso de la extension de `VS Code`, llamada `REST Client`, desde la cual ya estan configuradas para pruebas las peticiones, solo hace configurar los datos de tu repositorio

```
@projectId = mi-repositorio-de-pruebas
@branch = main
```