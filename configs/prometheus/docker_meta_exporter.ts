const DOCKER_SOCK = "/var/run/docker.sock";
const PORT = 9417;
const SCRAPE_INTERVAL_MS = 15_000;

type DockerContainer = {
  Id: string;
  Names: string[];
  Labels?: Record<string, string>;
};

let metricsBody = "# TYPE shipgo_docker_container_info gauge\n";

function escapeLabel(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/"/g, '\\"');
}

async function dockerGet<T>(path: string): Promise<T> {
  const res = await fetch(`http://localhost${path}`, {
    // @ts-expect-error Bun supports unix socket via undici
    unix: DOCKER_SOCK,
  });
  if (!res.ok) {
    throw new Error(`docker ${path}: ${res.status}`);
  }
  return (await res.json()) as T;
}

async function refreshMetrics(): Promise<void> {
  const lines = [
    "# HELP shipgo_docker_container_info Docker container metadata (value=1).",
    "# TYPE shipgo_docker_container_info gauge",
  ];

  try {
    const containers = await dockerGet<DockerContainer[]>("/containers/json?all=0");
    for (const item of containers) {
      const cid = item.Id ?? "";
      const composeService = item.Labels?.["com.docker.compose.service"] ?? "";
      if (!cid || !composeService) continue;
      const name = (item.Names?.[0] ?? "").replace(/^\//, "");
      lines.push(
        `shipgo_docker_container_info{container_id="${escapeLabel(cid)}",compose_service="${escapeLabel(composeService)}",container_name="${escapeLabel(name)}"} 1`,
      );
    }
  } catch {
    lines.push("# docker socket unavailable");
  }

  metricsBody = `${lines.join("\n")}\n`;
}

await refreshMetrics();
setInterval(() => {
  void refreshMetrics();
}, SCRAPE_INTERVAL_MS);

Bun.serve({
  port: PORT,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname !== "/" && url.pathname !== "/metrics") {
      return new Response("Not Found", { status: 404 });
    }
    return new Response(metricsBody, {
      headers: { "Content-Type": "text/plain; version=0.0.4; charset=utf-8" },
    });
  },
});
