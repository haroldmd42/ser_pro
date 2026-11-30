# Vértice Académico — Plataforma Universitaria de Semestres, Materias, Cortes y Promedios

Aplicación web construida con **React 19**, **Vite 6**, **TypeScript**, **Tailwind CSS v4**, **Lucide Icons** y **Supabase** (Auth + Postgres Database con Row-Level Security endurecido).

## Seguridad y Protección contra Pérdida de Datos
- **Row-Level Security (RLS) Forzado en Supabase**:
  - Todas las tablas (`uni_profiles`, `uni_semesters`, `uni_subjects`, `uni_tasks`) tienen `FORCE ROW LEVEL SECURITY` activado y los permisos del rol anónimo (`anon`) revocados.
  - Las políticas `INSERT` y `UPDATE` validan la propiedad cruzada de llaves foráneas (`semester_id` y `subject_id`) para impedir ataques de referencia directa a objetos (IDOR).
- **Sanitización y Defensa en el Cliente (`src/core/utils/security.ts`)**:
  - Limpieza de caracteres de control, normalización Unicode, validación estricta de UUIDs, colores hexadecimales y rangos numéricos.
  - Limitador de velocidad (*Client Rate Limiter*) contra intentos repetitivos de inicio de sesión.
  - Encabezados `Content-Security-Policy` (CSP) y `Referrer-Policy` configurados en `index.html`.
- **Respaldo y Restauración Local (`.JSON`)**:
  - Desde el botón de Configuración (icono de engranaje en el menú lateral), puedes descargar un respaldo completo en `.json` de todos tus semestres, materias, cortes y notas, o restaurarlo sin sobrescribir ni perder información existente.

## Despliegue en GitHub Pages
El proyecto ya incluye:
1. **`base: './'`** en `vite.config.ts` para que las rutas de recursos funcionen en cualquier URL de repositorio (`https://<usuario>.github.io/<repositorio>/`).
2. **Generación automática de `dist/404.html` y `dist/.nojekyll`** al ejecutar `npm run build`.
3. **GitHub Actions Workflow (`.github/workflows/deploy.yml`)** para despliegue automático.

### Pasos para publicar en GitHub Pages:
1. Sube este proyecto a un repositorio en GitHub (en la rama `main` o `master`):
   ```bash
   git init
   git add .
   git commit -m "feat: portal universitario Vertice Academico"
   git branch -M main
   git remote add origin https://github.com/<TU_USUARIO>/<TU_REPOSITORIO>.git
   git push -u origin main
   ```
2. En tu repositorio de GitHub, ve a **Settings** → **Pages**.
3. En **Build and deployment** → **Source**, selecciona **GitHub Actions**.
4. El workflow `Deploy to GitHub Pages` compilará y publicará tu aplicación automáticamente.
5. *(Importante en Supabase)*: Una vez tengas la URL pública de GitHub Pages (ej. `https://<tu_usuario>.github.io/<tu_repositorio>`), agrégala en tu panel de Supabase en **Authentication** → **URL Configuration** → **Site URL** y **Redirect URLs**.
