/* Conexión con Supabase.
   - Vacío  → modo DEMO: los datos se guardan solo en este navegador y se elige el rol con «Ver como».
   - Lleno  → modo NUBE: datos compartidos, inicio de sesión y archivos en Supabase.
   Los dos valores están en Supabase → Project Settings → API (Project URL y la clave «anon public»).
   La clave «anon» es pública por diseño: lo que protege los datos son los permisos de esquema.sql. */
window.RACKERS_CONFIG = {
  supabaseUrl: 'https://cbojxzlemdateowcdguj.supabase.co',
  supabaseAnonKey: 'sb_publishable_y3M2s8I7lI-jc6kysj37RQ_TjcA6Q5E'   // clave «publishable» (equivale a la anon public)
};
