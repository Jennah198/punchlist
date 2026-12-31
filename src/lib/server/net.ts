import http from "node:http";
import net from "node:net";
import { lookup } from "node:dns/promises";

/**
 * The checker opens addresses that strangers type in. Without a guard, somebody could type an
 * internal address and read things only this server can reach (server-side request forgery).
 *
 * Checking the address first and letting the browser connect later isn't enough: a page can redirect,
 * load other hosts, or change its DNS answer in between. So the browser gets no direct way out. Every
 * connection goes through this proxy, which looks the name up, refuses anything that isn't a public
 * internet address, and connects to the exact address it just checked.
 */

const blocked = new net.BlockList();
for (const [base, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(base, bits, "ipv4");

const global6 = new net.BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const blocked6 = new net.BlockList();
for (const [base, bits] of [
  ["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20],
] as const) blocked6.addSubnet(base, bits, "ipv6");

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) return !blocked.check(ip, "ipv4");
  // Only ordinary global IPv6 passes, which also shuts out IPv4 addresses written as IPv6.
  if (net.isIPv6(ip)) return global6.check(ip, "ipv6") && !blocked6.check(ip, "ipv6");
  return false;
}

export class BadAddress extends Error {}

/** Turns what somebody typed into a web address we're willing to open, or explains why not. */
export function parseTarget(input: string): URL {
  const text = input.trim();
  if (!text) throw new BadAddress("Type a web address first.");
  if (text.length > 2000) throw new BadAddress("That address is too long.");
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    throw new BadAddress("That doesn't look like a web address. Try something like example.com.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BadAddress("Only http and https addresses work here.");
  if (url.username || url.password) throw new BadAddress("Remove the username and password from the address.");
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (net.isIP(host) ? !isPublicIp(host) : !host.includes(".") || /\.(local|localhost|internal|test|lan|home|arpa)$/i.test(host)) {
    throw new BadAddress("That address is only reachable on your own machine or network. Deploy the site first, or upload a screenshot.");
  }
  if (url.port && url.port !== "80" && url.port !== "443") throw new BadAddress("Only sites on the normal web ports work here.");
  url.hash = "";
  return url;
}

export type Resolver = (host: string) => Promise<string[]>;
const systemDns: Resolver = async (host) => (await lookup(host, { all: true })).map((a) => a.address);

export type GuardOptions = {
  resolve?: Resolver;
  /** Tests only: hosts sent to a fixture server instead of the internet. Never set by the app. */
  fixtures?: Record<string, number>;
  maxBytes?: number;
};

export type Guard = { port: number; blocked: string[]; close: () => Promise<void> };

export async function startGuard({ resolve = systemDns, fixtures, maxBytes = 40_000_000 }: GuardOptions = {}): Promise<Guard> {
  const refused: string[] = [];
  const open = new Set<net.Socket>();
  let used = 0;

  async function pick(host: string, port: number): Promise<{ address: string; port: number }> {
    const name = host.replace(/^\[|\]$/g, "");
    if (fixtures && Object.hasOwn(fixtures, name)) return { address: "127.0.0.1", port: fixtures[name] };
    if (port !== 80 && port !== 443) throw new BadAddress(`port ${port}`);
    const found = net.isIP(name) ? [name] : await resolve(name);
    // One private answer is enough to refuse the whole name.
    if (!found.length || !found.every(isPublicIp)) throw new BadAddress(name);
    return { address: found.find((ip) => net.isIPv4(ip)) ?? found[0], port };
  }

  function track(socket: net.Socket) {
    open.add(socket);
    socket.on("close", () => open.delete(socket));
    socket.on("error", () => socket.destroy());
    socket.setTimeout(30_000, () => socket.destroy());
  }
  function count(socket: net.Socket) {
    socket.on("data", (chunk: Buffer) => {
      used += chunk.length;
      if (used > maxBytes) for (const s of open) s.destroy();
    });
  }
  const deny = (host: string) => { if (refused.length < 50) refused.push(host); };

  const server = http.createServer(async (req, res) => {
    let url: URL;
    try {
      url = new URL(req.url ?? "");
      if (url.protocol !== "http:") throw new Error();
    } catch {
      res.writeHead(400).end();
      return;
    }
    try {
      const to = await pick(url.hostname, Number(url.port || 80));
      const headers = { ...req.headers };
      delete headers["proxy-connection"];
      const out = http.request(
        { host: to.address, port: to.port, method: req.method, path: url.pathname + url.search, headers, setHost: false },
        (reply) => {
          res.writeHead(reply.statusCode ?? 502, reply.headers);
          reply.pipe(res);
        },
      );
      out.on("socket", (s) => { track(s); count(s); });
      out.on("error", () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
      req.pipe(out);
    } catch (e) {
      if (!(e instanceof BadAddress)) return void res.destroy(); // The name doesn't exist.
      deny(url.hostname);
      if (!res.headersSent) res.writeHead(403).end();
    }
  });

  server.on("connect", async (req, client: net.Socket, head: Buffer) => {
    track(client);
    const at = /^(.*):(\d+)$/.exec(req.url ?? "");
    try {
      if (!at) throw new BadAddress("bad target");
      const to = await pick(at[1], Number(at[2]));
      const out = net.connect(to.port, to.address, () => {
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        if (head.length) out.write(head);
        out.pipe(client);
        client.pipe(out);
      });
      track(out);
      count(out);
      out.on("close", () => client.destroy());
      client.on("close", () => out.destroy());
    } catch (e) {
      const known = e instanceof BadAddress;
      if (known) deny(at?.[1] ?? "unknown");
      client.end(`HTTP/1.1 ${known ? "403 Forbidden" : "502 Bad Gateway"}\r\n\r\n`);
    }
  });
  server.on("connection", track);
  server.on("clientError", (_e, s) => s.destroy());

  await new Promise<void>((ok, bad) => server.once("error", bad).listen(0, "127.0.0.1", ok));
  return {
    port: (server.address() as net.AddressInfo).port,
    blocked: refused,
    close: () => new Promise((ok) => {
      server.close(() => ok());
      for (const s of open) s.destroy();
    }),
  };
}
