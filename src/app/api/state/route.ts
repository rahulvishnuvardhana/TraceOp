// State is stored in localStorage on the client.
// These routes are kept as stubs so old bookmarks don't 404.
export async function GET() {
  return Response.json({ state: null })
}

export async function POST() {
  return Response.json({ ok: true })
}
