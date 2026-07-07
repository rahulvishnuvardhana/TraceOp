// Logs are stored in localStorage on the client.
// These routes are kept as stubs so old bookmarks don't 404.
export async function GET() {
  return Response.json({ entries: [] })
}

export async function POST() {
  return Response.json({ ok: true })
}

export async function DELETE() {
  return Response.json({ ok: true })
}
