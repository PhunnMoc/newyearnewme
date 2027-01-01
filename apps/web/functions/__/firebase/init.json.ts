const DEFAULT_FIREBASE_AUTH_HOST = "new-year-new-me-ec054.firebaseapp.com";

interface CloudflarePagesContext {
  request: Request;
  env: {
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?: string;
  };
}

export async function onRequest(
  context: CloudflarePagesContext
): Promise<Response> {
  const { request, env } = context;
  const authHost =
    env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || DEFAULT_FIREBASE_AUTH_HOST;

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(
    `${incomingUrl.pathname}${incomingUrl.search}`,
    `https://${authHost}`
  );

  const headers = new Headers(request.headers);
  headers.delete("host");

  return fetch(upstreamUrl.toString(), {
    method: request.method,
    headers,
    redirect: "manual",
  });
}
