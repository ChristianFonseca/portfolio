# Portfolio — christianfonseca.dev

Sitio personal de Christian Fonseca, hecho con [Next.js](https://nextjs.org/) 15 (App Router), [React](https://react.dev/) 19 y [Tailwind CSS](https://tailwindcss.com/) 4: landing en inglés y español, blog, perfil académico, un asistente conversacional y un panel de administración para editar el contenido.

## Requisitos previos

- [Node.js](https://nodejs.org/) 18.18 o superior (el mínimo de Next.js 15).
- [pnpm](https://pnpm.io/): el repositorio usa `pnpm-lock.yaml`.

Si no tienes `pnpm`:

```bash
npm install -g pnpm
```

## Instalación

```bash
pnpm install
```

## Desarrollo

```bash
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000). Los cambios en `app/`, `components/` y `lib/` se recargan solos.

## Compilación para producción

```bash
pnpm build
pnpm start
```

`pnpm build` genera la versión optimizada en `.next/`; `pnpm start` la sirve.

## Verificación de tipos

```bash
pnpm typecheck
```

Corre `tsc --noEmit` sobre todo el proyecto.

## Tecnologías

- **Framework:** Next.js 15.5.25 (App Router), React 19.1.9
- **Estilos:** Tailwind CSS 4 + PostCSS
- **Componentes:** Radix UI (`@radix-ui/react-*`), Sonner, Vaul, Embla Carousel
- **Iconos:** Lucide React
- **Formularios y validación:** React Hook Form + Zod
- **Gráficos:** Recharts
- **Datos y servicios:** Postgres (cliente `postgres`), Resend para el correo de contacto (API REST) y Gemini para el asistente
