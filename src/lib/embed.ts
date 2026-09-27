// Free/open-source local embeddings via Transformers.js (no API cost, no key).
//
// Model: all-MiniLM-L6-v2 (384-dim, mean-pooled + L2-normalized) — the same
// dimension the pgvector columns and match_chunks() RPC expect. Runs in Node
// (seed scripts, server routes) and in the browser (WASM) unchanged.

// NOTE: @huggingface/transformers is heavy (ONNX/WASM). Importing it at module load
// pulls it into every serverless route that transitively imports this file, and it
// can fail to initialize in Vercel's runtime, taking the whole route down at load.
// So we import it LAZILY, only when an embedding is actually needed. Callers
// (e.g. lib/rag.ts) already treat embedding as best-effort and swallow failures,
// so RAG degrades gracefully instead of 500-ing the route.

const MODEL = 'Xenova/all-MiniLM-L6-v2'
export const EMBEDDING_DIM = 384

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pipePromise: Promise<any> | null = null

function getPipe() {
  if (!pipePromise) {
    pipePromise = import('@huggingface/transformers').then(m => m.pipeline('feature-extraction', MODEL))
  }
  return pipePromise
}

/** Embed a single string → 384-dim unit vector. */
export async function embed(text: string): Promise<number[]> {
  const pipe = await getPipe()
  const out = await pipe(text, { pooling: 'mean', normalize: true })
  return Array.from(out.data as Float32Array)
}

/** Embed many strings sequentially (small corpora; keeps memory flat). */
export async function embedMany(texts: string[]): Promise<number[][]> {
  const result: number[][] = []
  for (const t of texts) result.push(await embed(t))
  return result
}

// buildProfessorChunks lives in ./professorChunks (pure, no model deps).
