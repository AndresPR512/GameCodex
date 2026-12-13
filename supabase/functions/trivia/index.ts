// Edge Function "trivia". Contrato HTTP: supabase/functions/README.md
import "@supabase/functions-js/edge-runtime.d.ts";
import { crearAplicacion } from "./aplicacion.ts";

export default {
  fetch: crearAplicacion({ secretoIp: Deno.env.get("TRIVIA_IP_SECRET") }),
};
