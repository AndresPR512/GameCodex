// Une el manejador con @supabase/server:
//  - auth "publishable": exige la clave publicable del proyecto en la cabecera
//    apikey (jugadores anónimos, sin usuarios). No identifica a nadie.
//  - ctx.supabaseAdmin: cliente con la clave secreta que la plataforma inyecta
//    en la función; es el único que puede ejecutar las cuatro funciones.
//  - CORS y OPTIONS los resuelve withSupabase con estas cabeceras.
import { withSupabase } from "@supabase/server";
import { manejar } from "./manejador.ts";

// "*" es adecuado aquí: no hay cookies ni sesión de usuario, y CORS no frena a
// quien llama desde fuera de un navegador. También permite abrir la web con file://.
export const CABECERAS_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

interface Opciones {
  secretoIp: string | undefined;
  /** Solo para pruebas; en Supabase se leen las variables de la plataforma. */
  env?: Record<string, unknown>;
  supabaseOptions?: Record<string, unknown>;
}

export function crearAplicacion({ secretoIp, env, supabaseOptions }: Opciones) {
  return withSupabase(
    {
      auth: "publishable",
      cors: { headers: CABECERAS_CORS },
      errors: { detailed: false },
      env,
      supabaseOptions,
    } as Parameters<typeof withSupabase>[0],
    (req: Request, ctx: any) =>
      manejar(req, { rpc: (funcion, args) => ctx.supabaseAdmin.rpc(funcion, args), secretoIp }),
  );
}
