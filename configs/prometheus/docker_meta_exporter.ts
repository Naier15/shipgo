const DOCKER_SOCK = "/var/run/docker.sock";
const PORT = 9417;
const SCRAPE_INTERVAL_MS = 15_000;

type DockerContainer = {
  Id: string;
  Names: string[];
  Labels?: Record<string, string>;
};

type DockerStats = {
  cpu_stats?: {
    cpu_usage?: { total_usage?: number };
    system_cpu_usage?: number;
    online_cpus?: number;
  };
  precpu_stats?: {
    cpu_usage?: { total_usage?: number };
    system_cpu_usage?: number;
  };
  memory_stats?: {
    usage?: number;
    limit?: number;
  };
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

function cpuPercent(stats: DockerStats): number {
  const cpu = stats.cpu_stats?.cpu_usage?.total_usage ?? 0;
  const precpu = stats.precpu_stats?.cpu_usage?.total_usage ?? 0;
  const sys = stats.cpu_stats?.system_cpu_usage ?? 0;
  const presys = stats.precpu_stats?.system_cpu_usage ?? 0;
  const cpus = stats.cpu_stats?.online_cpus ?? 1;
  const delta = cpu - precpu;
  const sysDelta = sys - presys;
  if (sysDelta <= 0 || delta < 0) return 0;
  return (delta / sysDelta) * cpus * 100;
}

async function containerStats(id: string): Promise<DockerStats | null> {
  try {
    const res = await fetch(`http://localhost/containers/${id}/stats?stream=false`, {
      // @ts-expect-error Bun unix socket
      unix: DOCKER_SOCK,
    });
    if (!res.ok) return null;
    return (await res.json()) as DockerStats;
  } catch {
    return null;
  }
}

async function refreshMetrics(): Promise<void> {
  const lines = [
    "# HELP shipgo_docker_container_info Docker container metadata (value=1).",
    "# TYPE shipgo_docker_container_info gauge",
    "# HELP shipgo_container_cpu_percent CPU usage (% of one core), from Docker stats.",
    "# TYPE shipgo_container_cpu_percent gauge",
    "# HELP shipgo_container_memory_bytes Memory usage in bytes (Docker stats usage).",
    "# TYPE shipgo_container_memory_bytes gauge",
  ];

  try {
    const containers = await dockerGet<DockerContainer[]>("/containers/json?all=0");
    const withCompose = containers.filter((item) => {
      const cid = item.Id ?? "";
      const composeService = item.Labels?.["com.docker.compose.service"] ?? "";
      return cid && composeService;
    });

    const statsList = await Promise.all(
      withCompose.map(async (item) => ({
        item,
        stats: await containerStats(item.Id),
      })),
    );

    for (const { item, stats } of statsList) {
      const cid = item.Id;
      const composeService = item.Labels?.["com.docker.compose.service"] ?? "";
      const name = (item.Names?.[0] ?? "").replace(/^\//, "");
      const labels = `compose_service="${escapeLabel(composeService)}",container_name="${escapeLabel(name)}",container_id="${escapeLabel(cid)}"`;

      lines.push(`shipgo_docker_container_info{${labels}} 1`);

      if (!stats) continue;
      const cpu = cpuPercent(stats);
      const mem = stats.memory_stats?.usage ?? 0;
      lines.push(`shipgo_container_cpu_percent{${labels}} ${cpu.toFixed(4)}`);
      lines.push(`shipgo_container_memory_bytes{${labels}} ${mem}`);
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
