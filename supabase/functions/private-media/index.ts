import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireAuth } from "../_shared/auth.ts";

Deno.serve(async req => {
  const headers = { ...corsHeaders, "Cache-Control": "private, no-store", "Access-Control-Expose-Headers": "Content-Range, Accept-Ranges, Content-Length, Content-Disposition" };
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (!["GET", "HEAD"].includes(req.method)) return new Response(null, { status: 405, headers });
  const auth = await requireAuth(req);
  if (!auth.user) return new Response(null, { status: 401, headers });
  const url = new URL(req.url);
  const bucket = url.searchParams.get("bucket");
  const path = url.searchParams.get("path");
  if (!["lecture-recordings", "task-media"].includes(bucket ?? "") || !path || path.length > 2048 || path.includes("\\") || path.split("/").some(p => !p || p === "." || p === "..")) {
    return new Response(null, { status: 400, headers });
  }
  const upstreamHeaders = new Headers({ Authorization: req.headers.get("Authorization")!, apikey: Deno.env.get("SUPABASE_ANON_KEY")! });
  const range = req.headers.get("range");
  if (range) upstreamHeaders.set("Range", range);
  // Use the caller's token, never service_role or a reusable signed URL.
  const upstream = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/authenticated/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: req.method, headers: upstreamHeaders, redirect: "error", cache: "no-store",
  });
  const output = new Headers(headers);
  for (const name of ["content-type", "content-length", "content-range", "accept-ranges", "content-disposition"]) {
    if (upstream.headers.has(name)) output.set(name, upstream.headers.get(name)!);
  }
  return new Response(upstream.body, { status: upstream.status, headers: output });
});