import Parser from "rss-parser";

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 (internals-aggregator/1.0; +https://internals.niteshrajpurohit.in)",
    Accept: "application/rss+xml, application/atom+xml, text/xml, application/xml, */*",
  },
});

function normalizeTypography(text: string): string {
  return text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
}

const TRACKING_QUERY_PARAMS = new Set(["fbclid", "gclid", "mc_cid", "mc_eid", "ref"]);

export function normalizeSourceUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    parsed.hash = "";
    for (const key of Array.from(parsed.searchParams.keys())) {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.startsWith("utm_") ||
        TRACKING_QUERY_PARAMS.has(lowerKey) ||
        (lowerKey === "source" && (parsed.searchParams.get(key) || "").toLowerCase().startsWith("rss"))
      ) {
        parsed.searchParams.delete(key);
      }
    }
    const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    const search = parsed.searchParams.toString();
    return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${pathname}${search ? `?${search}` : ""}`;
  } catch {
    return trimmed.replace(/\/+$/, "").toLowerCase();
  }
}

const URL_VETO_SUBSTRINGS = [
  "/changelog",
  "/releases/",
  "/release-notes/",
  "/press/",
  "/announcements/",
  "disrupting-malicious-uses-of-ai",
  "/business/",
  "/customer-stories/",
  "/case-studies/",
  "-case-study",
  "/ads/customers/",
  "/form/",
  "/global-affairs/",
  "/news-insights/company-news/",
  "-webinar",
  "cx-spotlight",
  "employee-spotlight",
  "intern-spotlight",
  "intern-experience",
  "interest-form",
  "iso-27001",
  "iso-iec-42001",
  "c5-accreditation",
  "series-seed-announcement",
  "-series-a",
  "-series-b",
  "-series-c",
  "-to-acquire-",
  "-is-acquiring-",
  "joins-supabase",
  "joins-hf",
  "config-2026-recap",
  "accelerator-recap",
  "-cohort",
  "ai-accelerator",
  "deloittes-technology-fast-500",
  "inference-providers-",
];

export function isDisqualifiedByUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || !trimmed.startsWith("http")) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return true;
    }
    const lowerHost = parsed.hostname.toLowerCase();
    const lowerPath = parsed.pathname.toLowerCase();
    // Datadog's main /blog/ feed is mostly product/integration marketing; only /blog/engineering/ is engineering
    if (
      lowerHost.endsWith("datadoghq.com") &&
      lowerPath.startsWith("/blog/") &&
      !lowerPath.startsWith("/blog/engineering/")
    ) {
      return true;
    }
    const target = `${lowerPath}${parsed.search.toLowerCase()}`;
    return URL_VETO_SUBSTRINGS.some((sub) => target.includes(sub));
  } catch {
    return true;
  }
}

// 1a. Hard Title Vetoes: NEVER exempted even when a title starts with "How we built..."
const HARD_TITLE_VETO_PATTERNS: RegExp[] = [
  // Forms, Public Policy, Geopolitics, Lobbying & Off-Topic Research
  /\b(interest\s+form|public\s+policy|policy\s+agenda|political\s+advocacy|tech\s+policy|industrial\s+policy|government\s+relations|national\s+security\s+(?:partnerships?|modernization))\b/i,
  /\b(tariffs?\s+campaign|influence\s+(?:activity|content\s+network)|regulatory\s+framework|societal\s+resilience|advocacy\s+agenda|amicus\s+brief)\b/i,
  /\b(economic\s+research\s+exchange|funding\s+grants?|grant\s+program|fellowship\s+program|teen\s+development)\b/i,
  /\b(gambling\s+spam\s+network|political\s+commenting\s+network|disrupting\s+malicious\s+uses\s+of\s+ai)\b/i,
  /\b(united\s+nations|security\s+council|governor\s+[a-z]+|department\s+of\s+energy|democratic\s+oversight|joint\s+statement|effingham\s+county)\b/i,
  /\b(disclosure\s+policy|outbound\s+coordinated\s+disclosure)\b/i,
  /\b(scaling\s+social\s+science|scaling\s+ai\s+for\s+everyone|scaling\s+ai\s+literacy|scaling\s+accounting|setting\s+a\s+new\s+standard\s+for\s+responsible\s+ai)\b/i,
  /\b(cardiovascular|kidney-metabolic|road\s+segment\s+crash|ev\s+range\s+anxiety|port\s+availability)\b/i,

  // HR, Executive Hires, Team-Building, Spotlights & Career Profiles
  /\b(design\s+team|marketing\s+team|sales\s+team|intern\s+experience|intern\s+spotlight|life\s+at\s+[A-Z]|meet\s+the\s+team|employee\s+spotlight|cx\s+spotlight|customer\s+experience\s+spotlight|why\s+i\s+joined|we\s+are\s+hiring|exit\s+interview|interview\s+questions|dream\s+job|forward\s+deployed\s+engineers|leads\s+r&d\s+at)\b/i,
  /\b(appointed\s+as|appoints\s+.+\s+as|joins\s+(?:[\w.-]+\s+)?as|executive\s+team|welcoming\s+our\s+new|hires?\s+as|c-suite)\b/i,

  // Compliance, Certifications, Analyst Awards, Funding, M&A & Commercial Deals
  /\b(iso(?:\/iec)?\s*\d+|c5\s+accreditation|fedramp\s+high|certification|deloitte|technology\s+fast\s+\d+|named\s+a\s+leader\s+in\s+gartner|forrester\s+wave|magic\s+quadrant|gartner.*report)\b/i,
  /\b(series\s+[a-f]|funding\s+round|valuation|ipo|seed\s+round|venture\s+round|capital\s+raised|raises?\s+\$\d+|pledge[sd]?\s+\$\d+|earnings\s+call|shareholder\s+letter|quarterly\s+results|financial\s+results|fiscal\s+year)\b/i,
  /\b(strategic\s+(?:collaboration|partnership|alliance)|commercial\s+agreement|enterprise\s+agreement|is\s+acquiring|to\s+acquire|acquires|acquisition\s+of|joins\s+(?:supabase|[\w.-]+\s+to\s+accelerate)|is\s+joining\s+hugging\s+face|\bpartnership\b)\b/i,

  // Customer Case Studies & Sales Marketing
  /^how\s+(?!we\b|our\b|openai\b|discord\b|stripe\b|shopify\b|uber\b|canva\b|tailscale\b|linkedin\b|turbopack\b|turborepo\b|v0\b|linear\b|scylladb\b|clickhouse\b|supabase\b|cockroachdb\b|datadog\b|netflix\b|meta\b|aws\b|cloudflare\b|fastly\b|crowdstrike\b|github\b|gitlab\b|atlassian\b|slack\b|figma\b|vercel\b|planetscale\b|duckdb\b|fly\.io\b|fly\b|airbnb\b|spotify\b|google\b|anthropic\b|tigerbeetle\b|react\b|chrome\b|evil\s+martians\b|37signals\b|whatsapp\b|migrating\b)[\w\s.'-]+\s+(shipped|grew|delivers|powers|moved|built|scaled|protects|runs|uses|is\s+using|transforms|accelerates|chose|improved|reimagines|streamlines|replaces|replaced|modernizes|ships|serves|manages|cuts?|observes|captures|migrated|completed|defends|turns|brings|keeps|is\s+scaling|is\s+building|streams|achieved|eliminated)\b/i,
  /^how\s+(?:openai|vercel|figma|clickhouse|cockroachdb|supabase|datadog|fastly|scylladb|aws|hugging\s+face)\s+helped\b/i,
  /\b(customer\s+story|customer\s+spotlight|customer\s+success|client\s+story|case\s+study|conversion\s+optimization)\b/i,
  /\b(accelerates?\s+[\w\s-]+by\s+\d+x|cuts?\s+[\w\s-]+(?:costs?|time)\s+by\s+(?:up\s+to\s+)?\d+%|free\s+trials?\s+by\s+\d+%|more\s+organic\s+clicks|10\s+reasons\s+.+\s+choose\s+|why\s+\w+\s+can't\s+match\s+|wins\s+at\s+real-time\s+analytics|a\s+sports\s+betting\s+app\s+saved|two\s+betting\s+platforms|two\s+startups\s+at\s+global\s+scale|8\s+ai\s+use\s+cases|three\s+fintech\s+companies|largest\s+expansion\s+of\s+clickhouse|unifies\s+enterprise\s+ai\s+data\s+stack)\b/i,
  /^[\w.'-]+:\s+.*(?:with\s+(?:vercel|clickhouse|cockroachdb|scylladb)|scaling\s+a\s+powerful\s+documentation)/i,
  /\bfrom\s+[\w\s]+\s+to\s+[\w\s]+:\s+how\s+(?!we\b|openai\b|vercel\b|figma\b|slack\b|stripe\b|discord\b|shopify\b|netflix\b|uber\b|airbnb\b|meta\b|cloudflare\b|github\b)/i,
  /\b(delivering\s+llm-powered|building\s+agricultural\s+database|embedding\s+ai\s+into\s+developer\s+software|polimill\s+builds|blue\s+j's\s+approach|consensus\s+accelerates|ntt\s+data\s+group\s+cuts|flipsnack\s+grows|serhant\.'s\s+playbook|built\s+to\s+scale:\s+how\s+(?!we\b)|into\s+the\s+enterprise)\b/i,
];

// 1b. Loose Title Vetoes: immediate rejection of marketing headlines, product launch PR, changelogs, and events
const TITLE_VETO_PATTERNS: RegExp[] = [
  // General Availability & Feature Rollout Headlines
  /\b(now generally available|generally available( on| in| across)?|general availability|\bGA\b)\b/i,
  /\b(now available( on| in| for| across)?|is now available|now in (?:research |public |open )?(?:preview|beta|alpha|early access)|(?:public|private|open)\s+(?:preview|beta|alpha)|v\d+\.\d+\s+alpha)\b/i,
  /\b(available on [a-zA-Z\s]*(gateway|marketplace|catalog|hub|cloud))\b/i,
  /\b(introducing support for|added support for|now supported on|now live on)\b/i,
  /\b[a-zA-Z0-9\s]+\s+[0-9]+\.[0-9]+\s+(is\s+)?now available\b/i,

  // Product / Feature Launch Announcements, Tutorials & Changelogs
  /(?:^|:\s*)(announcing|introducing|meet|welcome to|new in)\b/i,
  /^welcome\s+gemma\b/i,
  /^getting\s+started\s+with\b/i,
  /\b(what's new in|monthly roundup|weekly roundup|quarterly update|product update|changelog|release notes|release\s+\d{2}\.\d+|availability report|api updates)\b/i,
  /\b(this release (targets|introduces|brings|adds|fixes))\b/i,
  /^v?[0-9]+\.[0-9]+/i,
  /^release\s+v/i,
  /^announcing\s+[\w\s.-]+\s+v?[0-9]+\.[0-9]+/i,
  /^(?:ai|workflow|chat)\s+sdk\s+\d+/i,
  /\bv?\d+\.\d+(?:\.\d+)?\s*(?::\s+\d|is\s+here\b|is\s+out\b)/i,
  /merge\s+pull\s+request/i,
  /release\s+changelog/i,
  /\b(on\s+hugging\s+face\s+inference\s+providers|official\s+(?:chatgpt\s+app|claude\s+connector|[\w\s]+\s+sdks?\s+for)|is\s+now\s+on\s+postgres|coming\s+to\s+the\s+vercel\s+marketplace|joins\s+aws\s+marketplace|linked\s+billing|customer\s+notifications\s+for|inference\s+for\s+pros)\b/i,

  // Corporate PR, Partnerships & Office Openings
  /\b(partner(s|ed|ing)?\s+(with|for|to)|partnership\s+(with|to|for)|join forces|teams? up with|teaming up with|\bx\s+[A-Z][a-zA-Z0-9]+)\b/i,
  /\b(partner network|sovereign enterprise|for enterprise|for enterprise apps)\b/i,
  // Office/campus openings. Kept narrow (max one word between, no "center") so that
  // infrastructure posts like "Building a new data center network" are not vetoed.
  /\b(opens?|opening|new)\s+(?:[a-zA-Z]+\s+)?(hub|office|offices|headquarters|campus)\b/i,
  /\b(terms of service update|privacy policy update|brand refresh|new logo|rebrand)\b/i,
  /\b(collaborate to (reimagine|transform|bring)|collaborator for (our|creative|sales|cfo))\b/i,
  /\b(bring [a-zA-Z\s]+ to all citizens)\b/i,

  // Pricing, Sales & Store Promos (note: whitespace/$ boundary instead of broken \b$)
  /\b(pricing change|price update|discount|lower pricing|reduced pricing|cutting\s+.*prices|price reduction|new pricing|price decrease|price increase|black friday|cyber monday|improved infrastructure pricing)\b/i,
  /(?:^|\s)\$[0-9]+\s+metal\b/i,
  /\b(training subscription|ai competency|university course|rust shop|20% sale|store sale|sale on most items|merch)\b/i,

  // Events, Conferences, Talks, Webinars, Accelerators & Podcasts
  /\b(webinar|conference recap|visit our booth|fireside chat|panel discussion|roundtable|watch the recording|podcast episode|ship\s+202[0-9]\s+recap|p99 conf|summit|keynote|roachfest|conference preview|security roundup|hackathon|bounty|user\s+group\s+workshop|afrotech|re:invent|config\s+202\d|accelerator|cohort|skills\s+night|new\s+grads\s+tokens)\b/i,
  /(?:^|\s)\$1m\b|(?:^|\s)\$[0-9]+m\s+in\s+credits\b/i,

  // End-user product guides, product marketing pitches & non-engineering essays
  /\b(prototyping\s+with\s+canvas|writing\s+with\s+canvas|explore\s+the\s+codex|helps\s+keep\s+your\s+[\w\s]+\s+account\s+safe|working\s+remotely,\s+staying\s+connected|who\s+can\s+write\s+to\s+your\s+aws\s+database|sovereign\s+ai\s+starts|the\s+nlp\s+course\s+is\s+becoming|inclusive\s+classroom|the\s+future\s+of\s+design\s+is\s+code\s+and\s+canvas|bringing\s+figma\s+make\s+to\s+the\s+canvas|agents,\s+meet\s+the\s+figma\s+canvas|workflow\s+lab:|automate\s+cockroachdb\s+operations\s+with\s+ai\s+using\s+cockroach\s+university|tech\s+leaders\s+know\s+ai\s+is\s+scaling|the\s+state\s+of\s+production\s+ai|agent\s+responsibly)\b/i,
  /\b(?:with\s+datadog(?:\s|$)|in\s+datadog(?:\s|$)|datadog\s+(?:observability\s+pipelines|crown\s+jewels|agent\s+observability|code\s+security|rum|mcp\s+server|ai\s+gateway|ci\/cd\s+optimization|iac\s+security|incident\s+response|instrumentation|experiments))\b/i,
];

// 2. High-Confidence Content-Only Vetoes: applied to body summary to reject non-technical articles without false-vetoing technical posts
const CONTENT_VETO_PATTERNS: RegExp[] = [
  /\b(share your story|tell us what you think|community survey|take the survey|feedback form)\b/i,
  /\b(robot exposure index|physical job tasks|jobs? will robots do|predict the jobs)\b/i,
  /\b(diversity report|sustainability report|carbon footprint|our pledge|our commitment)\b/i,
  /\b(quarterly results|investor relations|shareholder letter|earnings conference call)\b/i,
  /\b(we are hiring|apply now for|join our team as a|explore open roles|open positions at|marketing team built)\b/i,
  /\b(reshape society)\b/i,
];

// Core architectural, systems, security & cloud engineering markers
const CORE_TECHNICAL_MARKERS = [
  // Systems & Architecture
  "latency",
  "throughput",
  "distributed system",
  "distributed systems",
  "distributed",
  "concurrency",
  "multithreading",
  "thread",
  "threads",
  "async",
  "sharding",
  "replication",
  "kernel",
  "microservices",
  "monolith",
  "bare-metal",
  "task queue",
  "benchmark",
  "benchmarking",
  "benchmarked",
  "inference",
  "quantization",
  "kv cache",
  "pipeline",
  "memory allocator",
  "memory allocation",
  "gpu cluster",
  "zero-copy",
  "internals",
  "postmortem",
  "packet",
  "consensus",
  "raft",
  "paxos",
  "acid",
  "idempotency",
  "idempotent",
  "fault tolerance",
  "actor model",
  "load balancer",
  "service mesh",
  "observability",
  "chaos engineering",
  "rate limit",
  "rate limiting",
  "rate limiter",
  "backpressure",
  "event loop",
  "cold start",
  "cold starts",
  "durable execution",
  "queries per second",
  "qps",
  "p99",
  "tail latency",
  "in-memory",
  "time-series",
  "failure diagnosis",
  "api compatibility",

  // Security, Vulnerabilities & Cryptography
  "vulnerability",
  "vulnerabilities",
  "cve",
  "encryption",
  "cryptography",
  "tls",
  "ssl",
  "handshake",
  "authentication",
  "authorization",
  "zero-day",
  "fuzzing",
  "exploit",
  "sandbox",
  "sandboxing",
  "memory safety",
  "penetration testing",
  "security audit",

  // Reliability, Availability & Failure Analysis
  "outage",
  "outages",
  "incident",
  "root cause",
  "failover",
  "high availability",
  "slo",
  "sli",
  "sla",
  "scalability",

  // Data & Storage Engines
  "database",
  "databases",
  "storage engine",
  "postgres",
  "postgresql",
  "mysql",
  "sqlite",
  "cassandra",
  "redis",
  "rocksdb",
  "pebble",
  "vitess",
  "flink",
  "btree",
  "b-tree",
  "lsm",
  "lsm-tree",
  "nvme",
  "mvcc",
  "columnar",
  "parquet",
  "iceberg",
  "query planner",
  "database index",
  "database indexing",
  "indexing",
  "wal",
  "write-ahead log",
  "read replica",
  "shard",
  "shards",
  "vfs",
  "connection pool",
  "connection pooling",
  "on delete cascade",
  "foreign key",

  // Cloud, Infra & Networking
  "kubernetes",
  "k8s",
  "docker",
  "container",
  "containers",
  "anycast",
  "cdn",
  "networking",
  "routing",
  "dns",
  "bgp",
  "tcp",
  "udp",
  "quic",
  "http/3",
  "reverse proxy",
  "firecracker",
  "serverless",
  "wireguard",
  "ddos",
  "envoy",
  "istio",
  "terraform",
  "service discovery",
  "cluster",
  "clusters",

  // Low-Level, Compilers & Languages
  "rust",
  "zig",
  "c++",
  "golang",
  "compiler",
  "compilers",
  "type checker",
  "cpu profiler",
  "ast",
  "llvm",
  "webassembly",
  "wasm",
  "ebpf",
  "xdp",
  "io_uring",
  "seastar",
  "linux kernel",
  "memory management",
  "allocator",
  "assembly",
  "simd",
  "garbage collection",

  // Web & UI Systems
  "crdt",
  "crdts",
  "bundler",
  "local-first",
  "sync engine",
  "webgl",
  "webgpu",
  "virtual dom",
  "rendering engine",

  // AI & ML Systems
  "llm",
  "llms",
  "multimodal",
  "neural network",
  "transformer",
  "transformers",
  "triton",
  "cuda",
  "model training",
  "fine-tuning",
  "vector search",
  "vector database",
  "embedding",
  "embeddings",
  "rag",
  "vllm",
  "interpretability",
  "monosemanticity",
  "diffusion model",
  "reinforcement learning",
];

// Polysemous terms that often appear in PR, policy, HR, or non-SE articles.
// Worth +1 in title and +0 in body so they must be paired with another technical signal.
const AMBIGUOUS_TECHNICAL_MARKERS = [
  "security",
  "network",
  "infrastructure",
  "canvas",
  "availability",
  "profiling",
  "v8",
];

// Engineering Action Verbs
const ENGINEERING_ACTION_VERBS = [
  "migrated",
  "migrating",
  "migration",
  "migrations",
  "optimized",
  "optimizing",
  "optimization",
  "architected",
  "architecture",
  "reduced latency",
  "debugged",
  "debugging",
  "implemented",
  "implementing",
  "rewrote",
  "rewriting",
  "refactored",
  "refactoring",
  "profiled",
  "scaled",
  "scaling",
  "how we built",
  "how we designed",
  "how we scaled",
  "deep dive",
  "under the hood",
];

export function isDisqualifiedByVeto(title: string, content: string = ""): boolean {
  const normalizedTitle = normalizeTypography(title);
  const normalizedContent = normalizeTypography(content);
  const lowerTitle = normalizedTitle.toLowerCase();

  // Gate 0: Hard vetoes (policy/forms/HR/certs/awards/case-studies) are NEVER exempted
  for (const pattern of HARD_TITLE_VETO_PATTERNS) {
    if (pattern.test(normalizedTitle)) {
      return true;
    }
  }

  // If title explicitly signals systems engineering or incident analysis, exempt from looser promo patterns
  const isExplicitEngineeringTitle =
    lowerTitle.includes("how we built") ||
    lowerTitle.includes("how we scaled") ||
    lowerTitle.includes("how we migrated") ||
    lowerTitle.includes("how we designed") ||
    lowerTitle.includes("how we architected") ||
    lowerTitle.includes("under the hood") ||
    lowerTitle.includes("deep dive") ||
    lowerTitle.includes("postmortem") ||
    lowerTitle.includes("post-mortem") ||
    lowerTitle.includes("outage analysis") ||
    lowerTitle.includes("root cause analysis") ||
    lowerTitle.includes("incident review");

  if (!isExplicitEngineeringTitle) {
    // Gate 1: Check Looser Launch/Event/Tutorial Title Vetoes
    for (const pattern of TITLE_VETO_PATTERNS) {
      if (pattern.test(normalizedTitle)) {
        return true;
      }
    }
  }

  // Gate 2: Check Content-Only Vetoes (only for high-confidence non-technical categories like surveys/CSR)
  if (normalizedContent) {
    for (const pattern of CONTENT_VETO_PATTERNS) {
      if (pattern.test(normalizedContent)) {
        return true;
      }
    }
  }

  return false;
}

export function calculateTechnicalScore(title: string, content: string = ""): number {
  const normalizedTitle = normalizeTypography(title);
  const normalizedContent = normalizeTypography(content);
  let score = 0;

  // Explicit postmortem and software failure analysis terms get instant pass boost (+3 points)
  if (
    /\b(postmortem|post-mortem|outage|rca|incident|root\s+cause|disruption|memory\s+leak|deadlock|data\s+loss|(?:server|kernel|app|system|service|process|browser|driver)\s+crash|crash(?:es|ing|ed)?\s+(?:in|on|during|containment|recovery|dump|report|loop|bug))\b/i.test(
      normalizedTitle
    )
  ) {
    score += 3;
  }

  // Title matches on unambiguous technical markers (2 points each)
  for (const marker of CORE_TECHNICAL_MARKERS) {
    if (matchesKeyword(normalizedTitle, marker)) {
      score += 2;
    }
  }

  // Ambiguous single-word markers only contribute +1 in the title
  for (const marker of AMBIGUOUS_TECHNICAL_MARKERS) {
    if (matchesKeyword(normalizedTitle, marker)) {
      score += 1;
    }
  }

  for (const verb of ENGINEERING_ACTION_VERBS) {
    if (matchesKeyword(normalizedTitle, verb)) {
      score += 2;
    }
  }

  // Content matches on unambiguous markers add 1 point each
  if (normalizedContent) {
    for (const marker of CORE_TECHNICAL_MARKERS) {
      if (matchesKeyword(normalizedContent, marker)) {
        score += 1;
      }
    }
  }

  return score;
}

export function isTechnicalEngineeringArticle(title: string, content: string = ""): boolean {
  const normalizedTitle = normalizeTypography(title);
  const normalizedContent = normalizeTypography(content);

  // Gate 1: Check Universal Veto
  if (isDisqualifiedByVeto(normalizedTitle, normalizedContent)) {
    return false;
  }

  // Reject empty, broken, or ultra-short/category-only summaries (e.g. Google Research topic labels)
  const cleanContent = normalizedContent.trim();
  const strippedContent = cleanContent.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (
    !strippedContent ||
    strippedContent === "No content." ||
    strippedContent.length < 25 ||
    (strippedContent.length < 45 && !/[.!?]/.test(strippedContent))
  ) {
    return false;
  }

  // Reject malformed HTML fragments, markdown blocks, or broken sentence starts
  if (
    strippedContent.startsWith("```") ||
    /^(from is|is now|this release|\. [0-9]|on \. [0-9])/i.test(strippedContent) ||
    /GoogleAI Gateway/i.test(strippedContent) ||
    /\b(available on [a-zA-Z\s]*(gateway|marketplace|catalog))\b/i.test(strippedContent)
  ) {
    return false;
  }

  // Reject version tags, release numbers, and merge pull requests
  if (
    /^v?[0-9]+\.[0-9]+/i.test(normalizedTitle) ||
    /^release\s+v/i.test(normalizedTitle) ||
    /merge\s+pull\s+request/i.test(normalizedTitle) ||
    /release\s+changelog/i.test(normalizedTitle)
  ) {
    return false;
  }

  // Reject site-wide boilerplate marketing taglines
  const lowerContent = cleanContent.toLowerCase();
  if (
    lowerContent.includes("is an ai safety and research company") ||
    lowerContent.includes("overview of the latest") ||
    lowerContent.includes("stay tuned")
  ) {
    return false;
  }

  // Gate 2: Positive Technical Score (must have >= 2 points)
  const score = calculateTechnicalScore(normalizedTitle, cleanContent);
  return score >= 2;
}

export function isMarketingFluff(title: string, content: string = ""): boolean {
  return !isTechnicalEngineeringArticle(title, content);
}

// Refined 7-Pillar Technical Taxonomy with exact technical signals
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "AI & Machine Learning": [
    "llm",
    "large language model",
    "gpt",
    "gpu",
    "triton",
    "transformer",
    "transformers",
    "inference",
    "machine learning",
    "deep learning",
    "neural",
    "interpretability",
    "kv cache",
    "cuda",
    "quantization",
    "vllm",
    "model training",
    "fine-tuning",
    "embedding",
    "embeddings",
    "vector search",
    "vector database",
    "diffusion",
    "rag",
    "agentic",
    "claude",
    "llama",
    "gemini",
    "reinforcement learning",
    "rlhf",
    "pretraining",
    "synthetic data",
    "ai model",
    "ai models",
    "voice ai",
    "ai agent",
    "ai agents",
    "artificial intelligence",
    "foundation model",
    "foundation models",
    "mcp",
    "speech-to-text",
    "text-to-speech",
    "multimodal",
    "evals",
    "prompt engineering",
    "genai",
    "generative ai",
    "recommendation",
    "recommendations",
    "personalization",
    "search ranking",
  ],
  "Distributed Systems": [
    "distributed system",
    "distributed systems",
    "distributed",
    "consensus",
    "raft",
    "paxos",
    "microservices",
    "microservice",
    "rpc",
    "grpc",
    "event stream",
    "event streaming",
    "idempotency",
    "idempotent",
    "fault tolerance",
    "actor model",
    "kafka",
    "replication",
    "partition",
    "consistency",
    "active-active",
    "two-phase commit",
    "distributed transactions",
    "scalability",
    "queue",
    "queues",
    "queuing",
    "message queue",
    "pubsub",
    "data pipeline",
    "failover",
    "circuit breaker",
    "stream processing",
    "event-driven",
    "multi-region",
    "replication lag",
    "distributed cache",
    "distributed tracing",
    "load balancing",
    "opentelemetry",
    "vitess",
    "horizontal scaling",
    "horizontally scaling",
    "distributed lock",
    "sharding",
    "viewstamped replication",
    "leader leases",
    "service discovery",
  ],
  "Databases & Storage": [
    "postgres",
    "postgresql",
    "mysql",
    "sql",
    "database",
    "databases",
    "scylladb",
    "cassandra",
    "cockroachdb",
    "clickhouse",
    "sqlite",
    "duckdb",
    "tigerbeetle",
    "storage engine",
    "mvcc",
    "sharding",
    "acid",
    "cache",
    "caching",
    "redis",
    "rocksdb",
    "pebble",
    "btree",
    "b-tree",
    "lsm",
    "lsm-tree",
    "nvme",
    "pgvector",
    "columnar",
    "vitess",
    "query optimization",
    "connection pool",
    "database migration",
    "table partition",
    "read replica",
    "replicas",
    "data warehouse",
    "object storage",
    "blob storage",
    "filesystem",
    "s3",
    "write-ahead log",
    "wal",
    "indexes",
    "indexing",
  ],
  "Infrastructure & Cloud": [
    "kubernetes",
    "k8s",
    "docker",
    "container",
    "containers",
    "anycast",
    "cdn",
    "networking",
    "firecracker",
    "cloud infrastructure",
    "cloud",
    "aws",
    "gcp",
    "azure",
    "serverless",
    "dns",
    "bgp",
    "wireguard",
    "ddos",
    "reliability",
    "latency",
    "chaos engineering",
    "load balancer",
    "service mesh",
    "observability",
    "sre",
    "terraform",
    "monitoring",
    "packet",
    "telemetry",
    "tracing",
    "sandbox",
    "microvm",
    "vulnerability",
    "vulnerabilities",
    "cve",
    "rce",
    "security",
    "waf",
    "firewall",
    "routing",
    "router",
    "gateway",
    "tls",
    "ssl",
    "reverse proxy",
    "backbone",
    "datacenter",
  ],
  "Low-Level & Compilers": [
    "rust",
    "zig",
    "c++",
    "golang",
    "compiler",
    "compilers",
    "ast",
    "llvm",
    "webassembly",
    "wasm",
    "ebpf",
    "xdp",
    "linux kernel",
    "kernel",
    "memory management",
    "allocator",
    "assembly",
    "v8",
    "simd",
    "zero-copy",
    "concurrency",
    "garbage collection",
    "profiling",
    "flamegraph",
    "cpu optimization",
    "jit",
    "codegen",
    "bytecode",
    "linker",
    "multithreading",
    "lock-free",
    "atomics",
    "io_uring",
    "epoll",
    "cache locality",
    "systems programming",
    "memory safety",
    "syscall",
    "syscalls",
    "operating system",
    "os",
    "firmware",
    "driver",
    "drivers",
    "freebsd",
    "bare-metal",
  ],
  "Web & Platforms": [
    "frontend",
    "crdt",
    "crdts",
    "browser",
    "browsers",
    "typescript",
    "javascript",
    "react",
    "next.js",
    "turbopack",
    "bundler",
    "design system",
    "multiplayer",
    "local-first",
    "sync engine",
    "canvas",
    "rendering",
    "webgl",
    "webgpu",
    "ui",
    "css",
    "dom",
    "server components",
    "rsc",
    "streaming ssr",
    "hydration",
    "islands architecture",
    "state management",
    "core web vitals",
    "web vitals",
    "inp",
    "vite",
    "webpack",
    "rails",
    "ruby",
    "astro",
    "gatsby",
    "framework",
    "full-stack",
    "turborepo",
    "monorepo",
    "tailwind",
    "accessibility",
    "pwa",
    "node",
    "nodejs",
    "python",
    "backend",
  ],
};

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Keyword regexes are compiled once and reused (they are matched thousands of times per sync).
const keywordRegexCache = new Map<string, RegExp>();

function matchesKeyword(text: string, kw: string): boolean {
  if (!text) return false;
  let regex = keywordRegexCache.get(kw);
  if (!regex) {
    const escaped = escapeRegex(kw.toLowerCase());
    const prefix = /^[a-z0-9]/i.test(kw) ? "\\b" : "(?:^|\\s|[^a-zA-Z0-9])";
    const suffix = /[a-z0-9]$/i.test(kw) ? "\\b" : "(?:$|\\s|[^a-zA-Z0-9])";
    regex = new RegExp(`${prefix}${escaped}${suffix}`, "i");
    keywordRegexCache.set(kw, regex);
  }
  return regex.test(text);
}

export function detectCategories(
  title: string,
  summary: string,
  existingTags: string[] = []
): string[] {
  const detectedTags = new Set<string>();

  // Strictly preserve 'Classics' and 'Postmortems' tags
  if (existingTags.some((t) => t.toLowerCase() === "classics" || t.toLowerCase() === "★ classics")) {
    detectedTags.add("Classics");
  }
  if (existingTags.some((t) => t.toLowerCase() === "postmortems" || t.toLowerCase() === "postmortem")) {
    detectedTags.add("Postmortems");
  }

  // Auto-detect production postmortems & incident analyses (strictly title-driven to avoid false positives)
  if (
    /\b(postmortem|post-mortem|root\s+cause\s+analysis|\brca\b|incident\s+report|outage\s+analysis|service\s+disruption)\b/i.test(
      title
    ) ||
    (/\b(outage|disruption|downtime|major\s+incident)\b/i.test(title) &&
      /\b(postmortem|post-mortem|root\s+cause|retrospective|incident\s+report)\b/i.test(summary))
  ) {
    detectedTags.add("Postmortems");
  }

  // Score match count per category:
  // Title matches are weighted 5x (+5 points) vs Summary matches (+1 point)
  // to ensure the primary subject of the article always dictates the category.
  const categoryScores: { category: string; score: number }[] = [];

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (matchesKeyword(title, kw)) {
        score += 5;
      }
      if (matchesKeyword(summary, kw)) {
        score += 1;
      }
    }
    if (score > 0) {
      categoryScores.push({ category, score });
    }
  }

  // Sort categories by highest match score first
  categoryScores.sort((a, b) => b.score - a.score);

  // Take top category, and add second only if score is strong (>= 5) and >= topScore * 0.5
  if (categoryScores.length > 0) {
    const topScore = categoryScores[0].score;
    detectedTags.add(categoryScores[0].category);
    if (
      categoryScores.length > 1 &&
      categoryScores[1].score >= 5 &&
      categoryScores[1].score >= topScore * 0.5
    ) {
      detectedTags.add(categoryScores[1].category);
    }
  } else {
    // Preserve existing valid technical pillar or fallback
    const validPillars = Object.keys(CATEGORY_KEYWORDS);
    const existingPillars = existingTags.filter((t) => validPillars.includes(t));
    if (existingPillars.length > 0) {
      existingPillars.slice(0, 2).forEach((p) => detectedTags.add(p));
    } else {
      detectedTags.add("Infrastructure & Cloud");
    }
  }

  // Include specific keyword chips ONLY if explicitly present in the TITLE
  const specificSignals = [
    "Rust",
    "eBPF",
    "Kubernetes",
    "GPU",
    "PostgreSQL",
    "ClickHouse",
    "Kafka",
    "WebAssembly",
    "CRDT",
    "Linux Kernel",
    "Raft",
    "Vitess",
  ];
  for (const sig of specificSignals) {
    if (matchesKeyword(title, sig)) {
      detectedTags.add(sig);
    }
  }

  const tagsArray = Array.from(detectedTags);
  return tagsArray.slice(0, 4);
}

const NAMED_ENTITIES: Record<string, string> = {
  quot: '"',
  apos: "'",
  amp: "&",
  lt: "<",
  gt: ">",
  nbsp: " ",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

function safeFromCodePoint(code: number, original: string): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return original;
  try {
    return String.fromCodePoint(code);
  } catch {
    return original;
  }
}

export function decodeHtmlEntities(text: string): string {
  if (!text) return "";
  // Single pass so that "&amp;lt;" correctly becomes "&lt;" (not "<"), and
  // fromCodePoint so that astral characters such as emoji decode correctly.
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, body: string) => {
    if (body[0] === "#") {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      return safeFromCodePoint(code, match);
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

const TITLE_SITE_NAMES =
  "ClickHouse|Vercel|Stripe|Cloudflare|Netflix|OpenAI|Anthropic|GitHub|Slack|Uber|Canva|Meta|AWS|Discord|Tailscale|Fly\\.io|Datadog|Supabase|TigerBeetle|CockroachDB|ScyllaDB|PlanetScale|DuckDB|Hugging Face|Mistral|Chrome Developers|web\\.dev|React|Evil Martians|Google Research|The Cloudflare Blog";

// Only strip a site suffix when it is a separate trailing segment, e.g.
//   "Title | ClickHouse", "Title - Vercel", "Title — Cloudflare Blog", "Title - Engineering Blog"
// A hyphen must have whitespace on both sides so words like "Re-engineering" are untouched,
// and the suffix must end the title so "Title - Engineering lessons from X" is untouched.
const TITLE_SUFFIX_REGEX = new RegExp(
  `(?:\\s*\\|\\s*|\\s+[-—–•]\\s+)(?:(?:${TITLE_SITE_NAMES})(?:\\s+(?:Engineering\\s+)?Blog|\\s+Engineering)?|Engineering Blog|Engineering|Blog)\\s*$`,
  "i"
);

export function cleanTitle(title: string): string {
  if (!title) return "";
  const clean = decodeHtmlEntities(title).trim();
  const stripped = clean.replace(TITLE_SUFFIX_REGEX, "").trim();
  // Never reduce a title to nothing (e.g. a post literally titled "Engineering")
  return stripped || clean;
}

export function cleanHtmlSummary(htmlOrText: string = ""): string {
  if (!htmlOrText) return "";

  // 1. Strip all HTML tags
  const stripped = htmlOrText.replace(/<[^>]*>/g, " ");

  // 2. Decode all decimal, hex, and named HTML entities
  const text = decodeHtmlEntities(stripped)
    .replace(/\s+/g, " ")
    .trim();

  // 3. Extract first 1-2 clean sentences (up to ~280 chars)
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g);
  if (sentences && sentences.length > 0) {
    const firstTwo = sentences.slice(0, 2).join("").trim();
    if (firstTwo.length > 30) {
      return firstTwo.length > 280 ? firstTwo.slice(0, 277) + "..." : firstTwo;
    }
  }

  return text.length > 280 ? text.slice(0, 277) + "..." : text;
}

// Used when a feed only exposes a short teaser, so the real length is unknown.
export const DEFAULT_READ_TIME = "5 min read";

export function estimateReadTime(text: string = ""): string {
  const plain = text.replace(/<[^>]*>/g, " ").trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  // Only compute a real estimate when we actually have the article body
  if (words > 250) {
    const minutes = Math.min(60, Math.max(2, Math.ceil(words / 220)));
    return `${minutes} min read`;
  }
  // Teaser-only feeds: we cannot know the length, so use one stable default
  // instead of a pseudo-random number.
  return DEFAULT_READ_TIME;
}

// Pick the longest text the feed gives us (full article body when available).
function longestText(...candidates: Array<unknown>): string {
  let best = "";
  for (const c of candidates) {
    if (typeof c === "string" && c.length > best.length) best = c;
  }
  return best;
}

function extractPublishedDate(html: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']article:published_time["']/i,
    /<meta[^>]+name=["'](?:date|publish[-_]?date|pubdate)["'][^>]+content=["']([^"']+)["']/i,
    /"datePublished"\s*:\s*"([^"]+)"/i,
    /<time[^>]+datetime=["']([^"']+)["']/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const d = new Date(m[1]);
      if (!isNaN(d.getTime()) && d.getTime() <= Date.now() + 24 * 3600 * 1000) {
        return d.toISOString();
      }
    }
  }
  return null;
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

export interface ParsedFeedItem {
  title: string;
  source_url: string;
  summary: string;
  tags: string[];
  read_time: string;
  published_at: string;
  slug: string;
}

export async function fetchAndParseFeed(
  feedUrl: string,
  existingUrls?: Set<string>
): Promise<ParsedFeedItem[]> {
  if (feedUrl.startsWith("custom:")) {
    return fetchCustomFeed(feedUrl, existingUrls);
  }

  // Feed-level failures (network, HTTP, invalid XML) are thrown so the caller can
  // report them in `failed_feeds`. Only individual corrupt items are skipped.
  {
    const feed = await parser.parseURL(feedUrl);
    if (!feed.items || feed.items.length === 0) {
      return [];
    }

    const parsedItems: ParsedFeedItem[] = [];

    for (const item of feed.items) {
      try {
        const title = cleanTitle(item.title || "");
        let link = (item.link || "").trim();
        if (!title || !link || !link.startsWith("http")) continue;

        // Normalize any relative CMS host errors (e.g. Cockroach Labs local RSS generator)
        if (link.startsWith("http://localhost:3000")) {
          link = link.replace("http://localhost:3000", "https://www.cockroachlabs.com");
        }

        // Quality filter 0: Fast URL veto - reject non-engineering paths and homepage-only URLs
        if (isDisqualifiedByUrl(link)) {
          continue;
        }

        // Fast 0ms skip: if already saved in database (normalized), don't do any processing
        const normalizedLink = normalizeSourceUrl(link);
        if (existingUrls && (existingUrls.has(normalizedLink) || existingUrls.has(link))) {
          continue;
        }

        const rawContent =
          item.contentSnippet ||
          item.content ||
          item.summary ||
          (item as Record<string, unknown>).description?.toString() ||
          (item as Record<string, unknown>)["content:encoded"]?.toString() ||
          "";

        // Check full-body content vetoes (surveys, hiring disclaimers, quarterly results) before summarizing
        if (isDisqualifiedByVeto(title, rawContent)) {
          continue;
        }

        // Score against the exact stored summary so sync and `?clean=true` stay consistent
        const summary = cleanHtmlSummary(rawContent);
        if (isMarketingFluff(title, summary)) {
          continue;
        }

        const tags = detectCategories(title, summary, item.categories || []);
        if (!tags || tags.length === 0) {
          continue;
        }
        const itemRecord = item as Record<string, unknown>;
        const read_time = estimateReadTime(
          longestText(
            itemRecord["content:encodedSnippet"],
            itemRecord["content:encoded"],
            item.contentSnippet,
            item.content,
            rawContent
          )
        );

        let published_at = new Date().toISOString();
        const rawDate = item.isoDate || item.pubDate;
        if (rawDate) {
          const parsedDate = new Date(rawDate);
          if (!isNaN(parsedDate.getTime())) {
            published_at = parsedDate.toISOString();
          }
        }

        parsedItems.push({
          title,
          source_url: normalizedLink,
          summary,
          tags,
          read_time,
          published_at,
          slug: generateSlug(title),
        });
      } catch (itemErr) {
        console.warn(`[RSS Parser] Skipping corrupt item in ${feedUrl}:`, itemErr);
      }
    }

    return parsedItems;
  }
}

// Lightweight, legal Open Graph crawler for sites without native RSS feeds
async function fetchCustomFeed(
  customUrl: string,
  existingUrls?: Set<string>
): Promise<ParsedFeedItem[]> {
  const type = customUrl.replace("custom:", "").trim();

  interface CustomConfig {
    listingUrl: string;
    baseUrl: string;
    linkRegex: RegExp;
    categoryHint: string;
  }

  const configs: Record<string, CustomConfig> = {
    anthropic: {
      listingUrl: "https://www.anthropic.com/research",
      baseUrl: "https://www.anthropic.com",
      linkRegex: /href="(\/research\/[a-z0-9-]+)"/gi,
      categoryHint: "AI & Machine Learning",
    },
    clickhouse: {
      listingUrl: "https://clickhouse.com/blog",
      baseUrl: "https://clickhouse.com",
      linkRegex: /href="(\/blog\/[a-z0-9-]+)"/gi,
      categoryHint: "Databases & Storage",
    },
    cockroachdb: {
      listingUrl: "https://www.cockroachlabs.com/blog/",
      baseUrl: "https://www.cockroachlabs.com",
      linkRegex: /href="(\/blog\/[a-z0-9-]+)"/gi,
      categoryHint: "Databases & Storage",
    },
    uber: {
      listingUrl: "https://www.uber.com/blog/engineering/",
      baseUrl: "https://www.uber.com",
      linkRegex: /href="(\/blog\/engineering\/[a-z0-9-]+)"/gi,
      categoryHint: "Infrastructure & Cloud",
    },
    linear: {
      listingUrl: "https://linear.app/blog",
      baseUrl: "https://linear.app",
      linkRegex: /href="(\/blog\/[a-z0-9-]+)"/gi,
      categoryHint: "Web & Platforms",
    },
    canva: {
      listingUrl: "https://canvatechblog.com/",
      baseUrl: "https://canvatechblog.com",
      linkRegex: /href="(\/[a-z0-9-]+)"/gi,
      categoryHint: "Web & Platforms",
    },
  };

  const config = configs[type];
  if (!config) throw new Error(`Unknown custom feed type "${type}"`);

  // Listing-page failures are thrown so the sync can report them in `failed_feeds`.
  {
    const res = await fetch(config.listingUrl, {
      headers: {
        "User-Agent": "internals-aggregator/1.0 (+https://internals.niteshrajpurohit.in; discovery engine)",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) throw new Error(`Listing page ${config.listingUrl} returned HTTP ${res.status}`);
    const html = await res.text();

    const matchedLinks = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = config.linkRegex.exec(html)) !== null) {
      const path = match[1];
      if (
        !path.includes("/team/") &&
        !path.includes("/category/") &&
        !path.includes("/tag/") &&
        !path.includes("/author/") &&
        path.length > 12
      ) {
        matchedLinks.add(path.startsWith("http") ? path : `${config.baseUrl}${path}`);
      }
      if (matchedLinks.size >= 5) break;
    }

    const items: ParsedFeedItem[] = [];
    const linksToFetch = Array.from(matchedLinks).filter((url) => {
      if (isDisqualifiedByUrl(url)) return false;
      const norm = normalizeSourceUrl(url);
      return !existingUrls || (!existingUrls.has(norm) && !existingUrls.has(url));
    });

    // Fetch Open Graph preview metadata for the un-synced matched articles concurrently
    await Promise.all(
      linksToFetch.map(async (url) => {
        try {
          const articleRes = await fetch(url, {
            headers: {
              "User-Agent": "internals-aggregator/1.0 (+https://internals.niteshrajpurohit.in; discovery engine)",
              Accept: "text/html",
            },
            signal: AbortSignal.timeout(6000),
          });

          if (!articleRes.ok) return;
          const pageHtml = await articleRes.text();

          // Extract Open Graph tags
          const ogTitleMatch =
            pageHtml.match(/<meta\s+property=["']og:title["']\s+content=["'](.*?)["']/i) ||
            pageHtml.match(/<meta\s+name=["']twitter:title["']\s+content=["'](.*?)["']/i) ||
            pageHtml.match(/<title>(.*?)<\/title>/i);

          const ogDescMatch =
            pageHtml.match(/<meta\s+property=["']og:description["']\s+content=["'](.*?)["']/i) ||
            pageHtml.match(/<meta\s+name=["']description["']\s+content=["'](.*?)["']/i);

          const title = ogTitleMatch ? cleanTitle(ogTitleMatch[1]) : "";
          if (!title) return;

          const summary = ogDescMatch ? cleanHtmlSummary(ogDescMatch[1]) : "";
          if (isMarketingFluff(title, summary)) return;

          const tags = detectCategories(title, summary, [config.categoryHint]);
          if (!tags || tags.length === 0) return;

          items.push({
            title,
            source_url: normalizeSourceUrl(url),
            summary,
            tags,
            // Only OG metadata is available here, so the length is unknown
            read_time: DEFAULT_READ_TIME,
            // Use the article's real publish date when the page exposes it
            published_at: extractPublishedDate(pageHtml) ?? new Date().toISOString(),
            slug: generateSlug(title),
          });
        } catch {
          // Skip individual article failure silently
        }
      })
    );

    return items;
  }
}

