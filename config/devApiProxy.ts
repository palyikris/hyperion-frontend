import type { ProxyOptions } from "vite";

export function createDevApiProxy(apiBaseUrl: string, trustedOrigin?: string): ProxyOptions {
  const upstream = new URL(apiBaseUrl);
  const apiPath = upstream.pathname.replace(/\/$/, "");

  return {
    target: upstream.origin,
    changeOrigin: true,
    ws: true,
    cookieDomainRewrite: "",
    rewrite: (path) => `${apiPath}${path.slice("/api".length)}`,
    // The upstream sees the proxy as its same-origin client. Validate the
    // browser's original Origin first, for both HTTP and WebSocket requests.
    headers: { origin: trustedOrigin ? new URL(trustedOrigin).origin : upstream.origin },
    bypass(request) {
      const scheme = "encrypted" in request.socket && request.socket.encrypted ? "https" : "http";
      const localOrigin = `${scheme}://${request.headers.host}`;
      if (request.headers.origin && request.headers.origin !== localOrigin) {
        return false;
      }
    },
  };
}
