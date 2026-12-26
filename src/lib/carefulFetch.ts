/** A request that gets no answer at all would keep the page waiting without a word. */
const PATIENCE_MS = 15_000

/**
 * An anonymous account is the only thing that says which plants are the visitor's, and it cannot be
 * had back once the browser has forgotten it. The sign-in library is quick to forget: it throws an
 * account away when the server refuses to renew it, even if that was only because too many people
 * on the same Wi-Fi came by at once. So on the way in, this turns every refusal that does not mean
 * "this account is gone" into "come back later", which the library waits out.
 */
export const carefulFetch: typeof fetch = async (input, init) => {
  const signal = init?.signal ?? abortedAfter(PATIENCE_MS)
  // The library asks again after most failures, but not after an "abort". Without this a silent
  // server would be asked four times, and the page would stay empty for over a minute.
  const answer = await fetch(input, { ...init, signal }).catch((error: unknown) => {
    throw signal.aborted ? new DOMException('No answer in time.', 'AbortError') : error
  })
  const address = input instanceof Request ? input.url : String(input)
  if (!/\/auth\/v1\/(token|signup)\b/.test(address)) return answer
  if (answer.ok) return byThisClock(answer)
  if (!address.includes('grant_type=refresh_token') || (await isGone(answer))) return answer
  return new Response(null, { status: 503 })
}

/**
 * The same as `AbortSignal.timeout`, which iPhones that stay on iOS 15 do not have. There every
 * request would fail before it was made, and the garden would never open.
 */
function abortedAfter(ms: number): AbortSignal {
  const patience = new AbortController()
  setTimeout(() => patience.abort(), ms)
  return patience.signal
}

/** What the server calls it when an account, or the token to renew it with, is no longer there. */
const GONE = [
  'refresh_token_not_found',
  'refresh_token_already_used',
  'session_not_found',
  'session_expired',
  'user_not_found',
  'user_banned',
]

async function isGone(answer: Response): Promise<boolean> {
  const said = await answer.clone().json().catch(() => null)
  if (!said) return false
  return answer.status === 400 || GONE.includes(said.error_code ?? said.code)
}

/**
 * Leaves out until when a sign-in lasts, so that the library works it out by the clock of this
 * device. Going by the server's, a device whose clock is slow would hold on to a sign-in that has
 * already run out, and be turned away until its own clock got there.
 */
async function byThisClock(answer: Response): Promise<Response> {
  const session = await answer.clone().json().catch(() => null)
  if (!session?.expires_in) return answer
  return new Response(JSON.stringify({ ...session, expires_at: undefined }), {
    status: answer.status,
    headers: { 'content-type': 'application/json' },
  })
}
