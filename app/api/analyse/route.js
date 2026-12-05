import { analyse } from "@/lib/engine";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const text = typeof body?.text === "string" ? body.text : "";
  if (text.trim().length < 12) {
    return Response.json({ error: "Give me a little more to work with." }, { status: 400 });
  }

  const started = performance.now();
  const result = analyse(text);

  return Response.json(
    { ...result, serverMs: Math.max(1, Math.round(performance.now() - started)) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
