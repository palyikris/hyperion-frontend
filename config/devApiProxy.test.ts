// @vitest-environment node
import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import { describe, expect, it } from "vitest";
import { createDevApiProxy } from "./devApiProxy";

describe("local API proxy", () => {
  it("preserves API paths and queries without duplicating the upstream prefix", () => {
    const proxy = createDevApiProxy("https://api.example.test/api/");
    expect(proxy.target).toBe("https://api.example.test");
    expect(proxy.rewrite!("/api/auth/login")).toBe("/api/auth/login");
    expect(proxy.rewrite!("/api/map?has_trash=true")).toBe("/api/map?has_trash=true");
  });

  it("forwards HTTP and WebSockets with the upstream origin and host-only cookies", () => {
    expect(createDevApiProxy("https://api.example.test/api")).toMatchObject({
      changeOrigin: true,
      ws: true,
      cookieDomainRewrite: "",
      headers: { origin: "https://api.example.test" },
    });
  });

  it("supports the backend's configured trusted origin behind a TLS-terminating proxy", () => {
    const proxy = createDevApiProxy("https://api.example.test/api", "http://api.example.test");
    expect(proxy.target).toBe("https://api.example.test");
    expect(proxy.headers).toEqual({ origin: "http://api.example.test" });
  });

  it.each([undefined, "http://localhost:5173"])("accepts a local request with Origin %s", async (origin) => {
    const proxy = createDevApiProxy("https://api.example.test/api");
    const request = new IncomingMessage(new Socket());
    request.headers.host = "localhost:5173";
    if (origin) request.headers.origin = origin;
    expect(await proxy.bypass!(request, undefined, proxy)).toBeUndefined();
  });

  it.each(["https://untrusted.example", "http://localhost:9999", "null"])("blocks an unrelated HTTP or WebSocket origin: %s", async (origin) => {
    const proxy = createDevApiProxy("https://api.example.test/api");
    const request = new IncomingMessage(new Socket());
    request.headers = { host: "localhost:5173", origin };
    expect(await proxy.bypass!(request, undefined, proxy)).toBe(false);
  });
});
