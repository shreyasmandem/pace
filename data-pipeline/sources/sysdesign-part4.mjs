// Placement System Design Curriculum — Part 4 (Modules 11–14: 24 HLD Case Studies + Production & Timed Mock Drills)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-sysdesign-urls.mjs.

export const SYSDESIGN_PART4 = [
  {
    id: 'sd-11-hld-infrastructure',
    title: '11 · HLD Case Studies: Core Infrastructure Systems',
    videoUrl: 'https://www.youtube.com/watch?v=iUU4O1sWtJA',
    problems: [
      {
        id: 'sd-hld-url-shortener',
        title: 'Design a URL Shortener (Bit.ly / TinyURL)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=iUU4O1sWtJA',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly',
          github: 'https://github.com/donnemartin/system-design-primer/tree/master/solutions/system_design/pastebin',
        },
        studyNote: `## Architecture Blueprint: Bit.ly (100:1 Read-Heavy)
- **API**: \`POST /v1/urls { longUrl, alias?, expiresAt? } → { shortCode }\`; \`GET /{shortCode} → 302 Redirect\` *(use **302 Temporary** if tracking click analytics; **301 Permanent** if minimizing server load via browser caching!)*.
- **Short Code Generation (7 chars Base62 = 3.5T URLs)**:
  - **Best Approach (Zero Collisions)**: Distributed **Counter Range Allocator** (ZooKeeper/Redis hands each app server a block of 1M IDs like \`[1M..2M)\`; server increments locally in RAM & Base62-encodes — zero DB round-trip per ID!).
  - **Alternative**: Random 7-char Base62 + DB \`UNIQUE\` constraint retry (avoids enumerable sequential URLs).
- **Storage & Caching**:
  - ~3 TB over 5 years → DynamoDB / Postgres partitioned by \`short_code\`.
  - **Redis Cache-Aside** (LRU + TTL) serves 95%+ hot redirects in **<5 ms**; **Bloom Filter** blocks cache-penetration lookups on bogus short codes.
- **Analytics**: Push click events async to **Kafka → Flink/ClickHouse** so redirects never block on analytics writes!`,
      },
      {
        id: 'sd-hld-rate-limiter',
        title: 'Design a Distributed Rate Limiter',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=MIJFyUPG4Z4',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter',
          doc: 'https://www.youtube.com/watch?v=FU4WlwfS3G0',
        },
        studyNote: `## Architecture Blueprint: Distributed Rate Limiter
- **Placement**: Enforce inside the **API Gateway** (Envoy/Kong middleware) before traffic hits backend services.
- **Data Flow**:
  \`\`\`text
  Client ─▶ API Gateway (Rate Limiter Plugin) ─▶ Redis Cluster (Lua Script: Token Bucket / Sliding Window)
               │ (if allowed)                           └─ Rules cached locally from Config DB (pushed via pub/sub)
               ▼
         Backend Microservices (else HTTP 429 + Retry-After header)
  \`\`\`
- **Solving Distributed Race Conditions**: Two gateway pods checking & decrementing a user's quota simultaneously can both pass if done in 2 Redis calls → pack read + refill + decrement into an **atomic Redis Lua script**!
- **Resilience & Multi-Region**:
  - **Fail-Open vs Fail-Closed**: If Redis hiccups, fail-open for general browsing (stay available), fail-closed for login/OTP/payments (stay secure).
  - **Hot Keys / High Scale**: Batch local gateway token leases (fetch 50 tokens at a time from Redis) to cut Redis QPS by 50× at tiny accuracy trade-off.`,
      },
      {
        id: 'sd-hld-id-generator',
        title: 'Design a Distributed Unique ID Generator (Twitter Snowflake)',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 4 & Ch. 8: 64-Bit IDs, Clocks & Time-Sortability',
        links: {
          youtube: 'https://www.youtube.com/watch?v=5V6Lam8GZo4',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know',
          github: 'https://github.com/ByteByteGoHq/system-design-101',
        },
        studyNote: `## Why Not Auto-Increment or UUIDv4?
- **DB Auto-Increment**: Single-point bottleneck; breaks under multi-shard writes.
- **UUIDv4 (128-bit random)**: Twice the index size, **not time-sortable**, causes terrible random B-Tree page splits!

### Twitter Snowflake (64-Bit Time-Sortable ID)
\`\`\`text
| 1 bit (0) | 41 bits: ms since custom epoch (69 yrs) | 5 bits: DC (32) | 5 bits: Machine (32) | 12 bits: Sequence (4096/ms) |
\`\`\`
- **Throughput**: Up to **4,096,000 IDs/sec per machine**, zero network coordination after startup (ZooKeeper assigns unique \`machine_id\` once on boot)!
- **Crucial DDIA Follow-Up — NTP Clock Rollback**:
  - If NTP steps wall clock backward, wait out small drifts (<5 ms) or refuse generation / switch to monotonic clock offset + alert so duplicate IDs are **never** emitted!
- **Modern Alternative**: **UUIDv7** (128-bit, 48-bit ms timestamp prefix + random bits, B-Tree friendly without needing machine IDs).`,
      },
      {
        id: 'sd-hld-kv-store',
        title: 'Design a Distributed Key-Value Store (Dynamo / Cassandra)',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 3, Ch. 5 & Ch. 6: LSM-Trees, Consistent Hashing, Quorums & Version Vectors',
        links: {
          youtube: 'https://www.youtube.com/watch?v=rnZmdmlR-2M',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/cassandra',
          doc: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf',
        },
        studyNote: `## The Ultimate Synthesis of DDIA Chapters 3, 5, 6 & 8!
| Problem | Architectural Solution |
|---|---|
| **Data Partitioning** | **Consistent Hashing Ring** with **Virtual Nodes** (even load, \`1/N\` rebalance) |
| **High Availability & Replication** | Replicate each key to first \`N\` distinct physical nodes clockwise (across racks/AZs) |
| **Tunable Consistency** | **Quorums** \`W + R > N\` (\`N=3, W=2, R=2\`) |
| **Conflict Detection** | **Version Vectors** (detect causal history vs concurrent siblings) |
| **Temporary Node Failure** | **Sloppy Quorum + Hinted Handoff** (replay hints when node returns) |
| **Permanent Drift / Sync** | **Read Repair** (on read path) + **Merkle-Tree Anti-Entropy** (background) |
| **Failure Detection** | Decentralized **Gossip Protocol** + Phi Accrual detector |
| **Local Storage Engine** | **WAL + Memtable + SSTables (LSM-Tree)** + Bloom Filters for high write throughput! |`,
      },
      {
        id: 'sd-hld-distributed-cache',
        title: 'Design a Distributed Cache (Memcached / Redis Cluster)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=iuqZvajTOyA',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-cache',
          doc: 'https://www.youtube.com/watch?v=Y8StDey3_6Q',
        },
        studyNote: `## Architecture Blueprint: Distributed Cache
- **Client Routing**: Partition-aware client library hashes key onto **Consistent Hash Ring / 16,384 Hash Slots** (fetched from ZooKeeper/Configuration Service or Gossip) → direct 1-hop TCP call to shard!
- **Per-Shard Internals**: Hash table + approximated LRU eviction + active/lazy TTL expiration; primary-replica pair per shard for HA failover.
- **Hard Deep Dives**:
  1. **Hot Key Overload** (1 celebrity profile hits 500k QPS, saturating 1 cache shard):
     - Add tiny **L1 In-Process App Cache** (5s TTL) on API servers, OR replicate hot keys across \`K\` salted copies (\`key#1..#K\`) and read randomly!
  2. **Cache Stampede**: Single-flight / lease tokens (Meta's **Memcache Lease** paper!) so only 1 caller recomputes on miss while others wait briefly.
  3. **Cold Start After Restart**: Warm top-K hot keys from snapshot or throttle DB miss concurrency via circuit breaker.`,
      },
      {
        id: 'sd-hld-web-crawler',
        title: 'Design a Distributed Web Crawler',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=krsuaUp__pM',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler',
          github: 'https://github.com/donnemartin/system-design-primer/tree/master/solutions/system_design/web_crawler',
        },
        studyNote: `## Architecture Blueprint: Distributed Web Crawler (1B Pages / Month)
\`\`\`text
Seed URLs ─▶ URL Frontier (Priority + Per-Host Politeness Queues)
                 │
                 ▼
          Fetcher Workers (DNS Cache + robots.txt Cache + HTTP Client)
                 │
                 ▼
       Content Parser & Dedup (SimHash) ─▶ S3/Blob Store + Extract Links ─▶ URL Dedup (Bloom Filter) ─▶ Frontier
\`\`\`
### 4 Crucial Deep Dives Interviewers Always Probe
1. **Politeness (Never DDoS a Website!)**: Route all URLs for the same domain (e.g. \`wikipedia.org\`) to the **same host queue** and enforce a minimum crawl delay (from \`robots.txt\`, e.g., 1 req/sec per host).
2. **Prioritization**: Separate **Front Queues** (high PageRank / news sites crawled hourly vs static blogs monthly) feeding **Back Queues** (one per host).
3. **Deduplication**: **URL Seen** = Bloom Filter + RocksDB/KV store; **Duplicate Content** = **SimHash / MinHash** fingerprints (catches identical pages under different URLs!).
4. **Crawler Traps**: Cap max URL depth, max pages per domain, and strip infinite calendar/query-param loops; maintain local **DNS cache** (DNS is a huge bottleneck at 10k pages/sec!).`,
      },
      {
        id: 'sd-hld-notification',
        title: 'Design a Scalable Notification Service (Push / SMS / Email)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=bBTPZ9NdSk8',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/notification-system',
          doc: 'https://www.youtube.com/watch?v=IScGMqojqKE',
        },
        studyNote: `## Architecture Blueprint: Multi-Channel Notification Platform
\`\`\`text
Producers ─▶ Notification API ─▶ Validate + User Prefs/Opt-Out + Rate Cap
                                        │
                      ┌─────────────────┼─────────────────┐
                      ▼                 ▼                 ▼
               [Kafka: High/OTP]  [Kafka: Normal]  [Kafka: Marketing]
                      │                 │                 │
                      ▼                 ▼                 ▼
               Channel Workers (APNs/FCM Push, Twilio SMS, SES Email) ─▶ Retry/DLQ + Delivery Log
\`\`\`
### Key Placement Deep Dives
- **Priority Isolation**: Put **OTPs / Fraud Alerts** on a dedicated High-Priority Kafka topic + worker pool so a 10M-user Marketing blast NEVER delays OTPs by 5 minutes!
- **Deduplication (At-Least-Once → Effectively-Once)**: Require caller \`notification_id\` (idempotency key) checked in Redis/DB so retries don't spam the user 3 times.
- **User Fatigue & Preferences**: Check per-user opt-outs, quiet hours (timezone-aware), and frequency caps (e.g., ≤3 promo pushes/day) before dispatch.
- **Multi-Provider Failover**: Abstract SMS/Email behind a Provider Router that switches from Twilio → Vonage automatically if error rate spikes!`,
      },
      {
        id: 'sd-hld-job-scheduler',
        title: 'Design a Distributed Job Scheduler / Cron Service',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=pzDwYHRzEnk',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/job-scheduler',
          doc: 'https://www.hellointerview.com/learn/system-design/in-the-wild/slack-job-queue',
        },
        studyNote: `## Architecture Blueprint: Distributed Job Scheduler
- **Schema**: \`jobs(job_id, cron_expr, payload, status)\` + \`executions(exec_id, job_id, run_at, status, leased_until, attempt)\` indexed on \`(status, run_at)\` (sharded by \`bucket = floor(run_at / 1min)\` or hashed job_id).
- **Two-Stage Dispatch**:
  1. **Poller / Coordinator**: Every few seconds, scans due jobs (\`run_at <= now + 30s AND status = PENDING\`), atomically claims batch via \`UPDATE ... RETURNING\` (or \`SELECT ... FOR UPDATE SKIP LOCKED\`) and pushes to **Kafka / SQS**.
  2. **Worker Pool**: Pulls job, executes **idempotently**, sends periodic **heartbeats** extending \`leased_until\`, and marks \`COMPLETED\` (or schedules next cron run).
- **Fault Tolerance Deep Dives**:
  - **Crash Recovery**: If a worker dies mid-job, its lease expires → Sweeper resets \`status = PENDING\` for retry with exponential backoff → DLQ after \`max_retries\`.
  - **Preventing Duplicate Execution**: Pass \`exec_id\` as an **idempotency key** + fencing token to downstream targets (never guarantee strict exactly-once execution without idempotent handlers!).`,
      },
      {
        id: 'sd-hld-metrics-monitoring',
        title: 'Design a Distributed Metrics, Logging & Alerting System (Datadog / Prometheus)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=p_q-n09B8KA',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/metrics-monitoring',
          doc: 'https://www.hellointerview.com/learn/system-design/deep-dives/time-series-databases',
        },
        studyNote: `## Architecture Blueprint: Metrics & Alerting (Write-Heavy!)
- **Scale**: 100k servers × 50 metrics every 10s = **500k writes/sec**!
- **Pull vs Push Collection**:
  - **Pull (Prometheus)**: Collectors scrape \`/metrics\` HTTP endpoints — easy health checks, avoids stampede if agents misbehave.
  - **Push (StatsD / Datadog Agent)**: Local agent batches & aggregates over UDP/gRPC → works cleanly for short-lived serverless/batch jobs behind NAT!
- **Storage & Downsampling (Time-Series DB)**:
  - Buffer ingestion through **Kafka** → **Time-Series DB** (ClickHouse / Gorilla compression / InfluxDB / Prometheus TSDB) partitioned by time blocks.
  - **Rollups / Retention Tiers**: Keep 10-sec raw data for 7 days → downsample to 1-min averages/histograms for 30 days → 1-hour rollups for 1 year (cuts storage 90%+!).
- **Alerting Engine**: Stream evaluator (Flink) or periodic query runner evaluates threshold rules, **deduplicates & groups** flapping alerts (state machine \`OK → PENDING → FIRING\`) before paging PagerDuty/Slack!`,
      },
    ],
  },
  {
    id: 'sd-12-hld-social-media',
    title: '12 · HLD Case Studies: Social, Messaging & Media Platforms',
    videoUrl: 'https://www.youtube.com/watch?v=cr6p0n0N-VA',
    problems: [
      {
        id: 'sd-hld-whatsapp',
        title: 'Design WhatsApp / Real-Time Chat System (1:1 & Group)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=cr6p0n0N-VA',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp',
          doc: 'https://www.youtube.com/watch?v=vvhC64hQZMk',
        },
        studyNote: `## Architecture Blueprint: WhatsApp (50B Messages/Day)
\`\`\`text
User A ◀═WS═▶ Chat Gateway 1 ─▶ Chat Service ─▶ Cassandra/ScyllaDB (persist)
                                      │ (lookup User B's gateway in Redis)
                                      ├─▶ Online: Kafka/PubSub ─▶ Chat Gateway 2 ◀═WS═▶ User B
                                      └─▶ Offline: Push Notification Service (FCM/APNs)
\`\`\`
### 5 Must-Hit Deep Dives
1. **Stateful WebSocket Routing**: Each Gateway holds ~100k persistent sockets; Redis tracks \`userId → gatewayId\`. Use **L4 Load Balancer** + heartbeat pings for presence (\`online / last_seen\` with TTL = 30s).
2. **Message Ordering & IDs**: Generate **Snowflake / per-chat sequence IDs** + client \`client_msg_id\` for retry deduplication.
3. **Storage**: **Cassandra / ScyllaDB** with \`PRIMARY KEY ((chat_id, time_bucket), message_id)\` — handles massive write volume and instant paginated chat history scans!
4. **Delivery Receipts**: Single tick (server ACKed), double tick (receiver ACKed), blue tick (read event).
5. **Group Chat Fan-Out**: Cap group size (e.g. 1,024); look up group members (cached), route via per-user inbox queues or group topic. Media files go straight to **S3 via Presigned URLs** (encrypted client-side for E2EE!).`,
      },
      {
        id: 'sd-hld-news-feed',
        title: 'Design Twitter / Facebook News Feed (Hybrid Fan-Out)',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 1: Twitter Home Timeline Fan-Out Architecture',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Qj4-GruzyDU',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed',
          github: 'https://github.com/donnemartin/system-design-primer/tree/master/solutions/system_design/twitter',
        },
        studyNote: `## Architecture Blueprint: News Feed (Read-Heavy, Hybrid Fan-Out)
### The Signature Deep Dive (DDIA Ch. 1!)
- **Approach 1 — Fan-out-on-Read (Pull)**: Query \`FOLLOWS ⋈ POSTS\` on feed load. Fast writes, **way too slow** at 300k feed reads/sec.
- **Approach 2 — Fan-out-on-Write (Push)**: On publish, Kafka workers push \`post_id\` into every follower's **precomputed Redis List/ZSET** (capped at ~500 recent IDs). Feed load = 1 Redis read (<10 ms)! **Breaks on celebrities** (50M followers = 50M Redis writes per tweet!).
- **Production Solution — Hybrid Fan-Out**:
  - **Regular users (<10k followers)**: **Push** asynchronously via Kafka into active followers' Redis feed caches (skip inactive users >30 days!).
  - **Celebrities (>10k followers)**: **Do NOT fan out on write!** At feed-read time, fetch user's precomputed Redis feed + merge top recent posts from the few celebrities they follow (cached in Redis) using a K-way merge + ranking!
- **Storage**: Store only \`(post_id, timestamp)\` in Redis feed caches, then hydrate post bodies/counts from a **Post Cache + Media CDN**!`,
      },
      {
        id: 'sd-hld-instagram',
        title: 'Design Instagram (Photo Pipeline, Sharded Metadata & CDN)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=QmX2NPkJTKg',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/instagram',
          doc: 'https://www.hellointerview.com/learn/system-design/patterns/large-blobs',
        },
        studyNote: `## Architecture Blueprint: Instagram
- **Upload Flow**:
  1. Client requests **Presigned S3 URL** → uploads raw photo directly to S3.
  2. S3 event triggers **Kafka → Image Processing Workers** to strip EXIF metadata, generate multi-resolution WebP thumbnails (150px, 640px, 1080px), and run async moderation.
  3. Metadata saved to **Sharded Postgres / DynamoDB** (sharded by \`user_id\` so profile grids hit 1 shard!).
- **Read / Delivery Flow**: All images served from **Global CDN** (95%+ edge cache hit ratio, immutable hashed URLs).
- **High-Write Like/View Counters**:
  - Never run \`UPDATE posts SET likes = likes + 1\` directly on a viral post (row lock meltdown!).
  - Buffer increments in **Redis / Kafka → periodic batch flush** (or sharded counter buckets) to DB, while storing exact \`(user_id, post_id)\` rows to track "did I like this?".`,
      },
      {
        id: 'sd-hld-youtube-netflix',
        title: 'Design YouTube / Netflix (Transcoding DAG, Adaptive Bitrate HLS/DASH & CDN)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=IUrQ5_g3XKs',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/youtube',
          doc: 'https://www.youtube.com/watch?v=E5Ef_Kne17U',
        },
        studyNote: `## Architecture Blueprint: Video Streaming at Petabyte Scale
### 1. Upload & Parallel Transcoding Pipeline (DAG)
\`\`\`text
Creator ─▶ Chunked Multipart Upload ─▶ Raw S3 ─▶ Kafka ─▶ GOP Splitter (5s video chunks)
                                                               │
                                         Parallel Transcode Workers (360p, 720p, 1080p, 4K; H.264/AV1)
                                                               │
                                                               ▼
                                          Processed S3 + HLS/DASH Manifest (.m3u8) ─▶ Edge CDN
\`\`\`
- Splitting a 1-hour video into **independent 5-second GOP segments** lets 50 workers transcode in parallel (**50× faster publish time!**) and enables instant seeking!

### 2. Adaptive Bitrate Streaming (HLS / DASH)
- Video player downloads the **manifest file** listing available bitrates/resolutions and dynamically requests the next 4-second chunk at \`1080p\` on Wi-Fi or drops seamlessly to \`480p\` in an elevator — **zero buffering pauses!**

### 3. Global Edge Delivery
- Top ~5% popular videos serve **80%+ of global traffic** → cache hot segments on **Edge CDN PoPs** (Netflix pushes overnight to ISP-embedded **Open Connect** appliances!); cold long-tail videos pull on demand from S3 origin.`,
      },
      {
        id: 'sd-hld-typeahead',
        title: 'Design Search Autocomplete / Typeahead (<50ms Global)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=MCKX3n4-UR4',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/patterns',
          doc: 'https://www.youtube.com/watch?v=1moO3rn42uk',
        },
        studyNote: `## Architecture Blueprint: Search Typeahead
- **Latency Budget (<50 ms)**: Every keystroke triggers a request → use **client debouncing** (100–150 ms) + local browser cache + edge **CDN caching** for short 1–3 letter prefixes!
- **Read Path (Serving Layer)**:
  - In-memory **Trie servers** storing **precomputed \`top_k = 10\` suggestions right on every prefix node** → lookup is \`O(prefix_len)\` (~1 ms), zero subtree traversal!
  - **Sharding the Trie**: Don't shard alphabetically \`a–z\` evenly (\`'s'\` has 10× more queries than \`'z'\`) — use a **Range Map / Prefix Shard Table** (\`aa–am → Shard 1\`, \`an–az → Shard 2\`) replicated across regions!
- **Write / Aggregation Path (Async — NEVER update Trie live per keystroke!)**:
  - Log search queries to **Kafka → Flink/Spark** aggregating weighted frequencies (exponential time decay so trending news rises fast!).
  - Periodically rebuild immutable Trie snapshots every 15 min / hour and hot-swap on Trie servers (atomic pointer flip!).`,
      },
      {
        id: 'sd-hld-dropbox',
        title: 'Design Dropbox / Google Drive (Chunking, Delta Sync & Deduplication)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=_UZ1ngy-kOI',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/dropbox',
          doc: 'https://www.youtube.com/watch?v=Qi3Kzq_rlKQ',
        },
        studyNote: `## Architecture Blueprint: Cloud File Sync (Dropbox / Google Drive)
### 3 Signature Engineering Innovations
1. **Chunking + Delta Sync**:
   - Client splits files into **4 MB chunks** (or **Content-Defined Chunking** via Rabin fingerprinting so inserting 1 byte at start doesn't shift every subsequent chunk!).
   - Editing 1 slide in a 200 MB deck uploads **ONLY the 1 modified 4 MB chunk**!
2. **Content-Addressable Deduplication**:
   - Hash every chunk with **SHA-256** (\`chunk_id\`). Client sends chunk hashes to API first; server responds with ONLY missing hashes → upload directly to **S3 via Presigned URLs**! Saves massive bandwidth & storage.
3. **Metadata vs Block Separation**:
   - **Metadata DB (Sharded Postgres)**: \`files\`, \`file_versions\`, \`file_chunks(file_id, version, chunk_order, sha256)\`, \`permissions\`.
   - **Sync Notification Service**: Long-polling / SSE / WebSocket pushes lightweight *"file X updated to v4"* signals to user's other devices, which then fetch only missing chunk hashes!
- **Offline Conflict Handling**: Track \`base_version\`; if server moved to \`v5\` while offline, save **"Conflicted Copy"** so zero user work is ever lost!`,
      },
      {
        id: 'sd-hld-google-docs',
        title: 'Design Google Docs Collaborative Editing (OT vs CRDTs & Presence)',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 5: Automatic Conflict Resolution — CRDTs & Operational Transformation',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Z2rK5ykKNSk',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/google-docs',
          doc: 'https://www.hellointerview.com/learn/system-design/in-the-wild/figma-multiplayer',
        },
        studyNote: `## Architecture Blueprint: Real-Time Multiplayer Docs
### The Core Challenge: Concurrent Character Edits
Doc starts as \`"CAT"\`. Alice inserts \`'S'\` at index 0 (\`"SCAT"\`); Bob deletes index 2 (\`"CA"\`). Naively applying Bob's \`delete(2)\` after Alice's insert deletes \`'A'\` instead of \`'T'\` → **diverged documents!**

### Two Proven Conflict-Resolution Engines
1. **Operational Transformation (OT — Google Docs)**:
   - Central **Document Server** assigns a strict serial order to ops and **transforms** incoming concurrent ops against prior ops (\`delete(2)\` shifts to \`delete(3)\`).
   - *Pro*: Compact memory & mature undo. *Con*: Needs a single authoritative server per active doc.
2. **CRDTs (Yjs / Automerge / Figma)**:
   - Every character gets a **globally unique fractional/Lamport ID** (no array indices!). Concurrent insertions/deletions commute mathematically → **peer-to-peer & offline-friendly** without central transform server!

### Scaling Active Documents
- Pin all users editing \`doc_id\` to the **same stateful Collaboration Server** (via consistent hash + ZooKeeper lease) so ops stay in RAM (<20 ms broadcast via WebSockets!).
- Persist operation log to append-only store + periodic compacted snapshots to S3!`,
      },
      {
        id: 'sd-hld-leetcode-judge',
        title: 'Design an Online Judge (LeetCode / Code Execution Sandbox)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=1xHADtekTNg',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/leetcode',
          doc: 'https://www.youtube.com/watch?v=NPg2iRtCr-I',
        },
        studyNote: `## Architecture Blueprint: LeetCode Online Judge
### The #1 Challenge: Safely Executing Untrusted Code at Contest Scale!
Never run user code directly on host servers (fork bombs, \`rm -rf /\`, reading \`/etc/passwd\`, crypto mining!):
\`\`\`text
Client ─▶ Submission API ─▶ DB (PENDING) + Kafka/SQS Queue
                                   │
                                   ▼
                 Pre-Warmed Sandbox Worker Pool (Firecracker microVM / gVisor / Locked Docker)
                    ├─ CPU/RAM cgroups (256MB, 2s TLE), --network=none, seccomp syscall blocklist, read-only FS
                    └─ Compile + Run Test Cases ─▶ Update DB + Push Result (SSE / Short Poll)
\`\`\`
### Key Interview Deep Dives
- **Contest Traffic Spikes (50k submissions in 30 sec)**: Queue decouples API from execution; **pre-warmed warm container pools** eliminate cold-start container boot delay (~500 ms → <20 ms!).
- **Isolation Trade-off**: Raw Docker shares host kernel (container escape risk) → production judges use **gVisor** or **AWS Firecracker microVMs** (dedicated kernel, ~125 ms boot).
- **Test Case Storage**: Store large test inputs/outputs in **S3** cached on worker NVMe disks!`,
      },
    ],
  },
  {
    id: 'sd-13-hld-commerce-geo',
    title: '13 · HLD Case Studies: Commerce, Geo & Real-Time Analytics',
    videoUrl: 'https://www.youtube.com/watch?v=fhdPyoO6aXI',
    problems: [
      {
        id: 'sd-hld-yelp-proximity',
        title: 'Design Yelp / Proximity Search Service (Geohash vs QuadTree)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=M4lR_Va97cQ',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/yelp',
          doc: 'https://www.hellointerview.com/learn/system-design/deep-dives/proximity-search',
        },
        studyNote: `## Architecture Blueprint: Proximity Service (Yelp / Google Places)
- **Workload Profile**: Extremely **read-heavy** (businesses rarely move!), ~50M POIs globally (~50 GB total — fits easily in RAM/Postgres!).
- **Spatial Search Engine Options**:
  1. **PostGIS (Postgres R-Tree)** or **Elasticsearch \`geo_point\`**: Cleanest production choice when combining radius + text/category/rating filters!
  2. **Geohash + Redis / Sharded KV**: Index \`geohash_precision_6 → [business_ids]\`; query center cell + **8 neighboring cells** to avoid boundary miss, then exact Haversine distance filter!
  3. **In-Memory QuadTree**: Adapts density automatically (NYC vs desert); rebuild snapshots asynchronously on rare business edits.
- **Caching**: Cache \`(geohash_cell, radius, category) → sorted business list\` in Redis (5-min TTL) + serve business photos via CDN!`,
      },
      {
        id: 'sd-hld-uber',
        title: 'Design Uber / Ride-Hailing (Driver Tracking, Matching & Trip State Machine)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=lsKU38RKQSo',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber',
          doc: 'https://www.youtube.com/watch?v=rUAdeHpCPq8',
        },
        studyNote: `## Architecture Blueprint: Uber (High-Write Geo + Matching!)
### Why Uber Is Fundamentally Harder Than Yelp
Yelp's places are static; Uber has **5M active drivers pinging \`(lat, lng)\` every 3–5 seconds = ~1M location writes/sec!** (Too write-heavy for disk R-Trees or locking QuadTrees!).

### Core Subsystems
1. **Location Ingestion Service**:
   - Adaptive ping interval (every 3s while active/en-route, 15s while idle/stationary).
   - Store latest driver positions in **sharded in-memory Redis Geo / Geohash/H3 Grid** (TTL 30s auto-evicts offline drivers!) — NEVER write every 3s ping to Postgres! (Stream raw GPS to Kafka → S3 for ETA/pricing/analytics).
2. **Matching / Dispatch Service**:
   - Rider requests trip → query Redis Geo for available drivers within 3 km → rank by **Road-Network ETA** (not straight-line distance!) → offer sequentially to top driver with **15-second distributed lock/lease** (prevents offering the same driver to 2 riders simultaneously!).
3. **Trip State Machine** (Postgres ACID):
   \`REQUESTED → MATCHED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED\` with idempotent state transitions + WebSocket/SSE live driver ETA updates to rider!`,
      },
      {
        id: 'sd-hld-ticketmaster',
        title: 'Design Ticketmaster / Flash Sale (Virtual Queue & Zero Double-Booking)',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 7: Concurrency Control, Locks & Contention',
        links: {
          youtube: 'https://www.youtube.com/watch?v=fhdPyoO6aXI',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster',
          doc: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/flash-sale',
        },
        studyNote: `## Architecture Blueprint: Ticketmaster (Extreme Contention!)
**The Core Challenge**: Taylor Swift drops 50,000 seats; 10 million fans hit "Buy" at 10:00:00 AM!

### 3-Layer Concurrency & Traffic Defense
1. **Layer 1 — Virtual Waiting Room (Admission Control)**:
   - Admit only ~5,000 users/min into the active seat-map checkout via a **Redis Queue / Signed Admission Token** so the DB never melts under 10M simultaneous connections!
2. **Layer 2 — Read/Write Separation for Seat Map**:
   - Serve event details & seat map layout via **CDN + Redis cache** (updated via CDC/events; slight 1s staleness on gray dots is acceptable — strict enforcement happens on click!).
3. **Layer 3 — Two-Phase Seat Reservation (10-Min Hold)**:
   - **Option A (Postgres ACID)**: \`UPDATE seats SET status='HELD', user_id=?, hold_expires_at=NOW()+10m WHERE seat_id IN (...) AND (status='AVAILABLE' OR hold_expires_at < NOW())\` — **zero double-bookings**, auto-expires abandoned holds even without a cron job!
   - **Option B (Redis Distributed Lock + DB Confirm)**: Fast \`SET seat:{id} {userId} NX EX 600\` gates contention before touching Postgres.
   - Finalize \`HELD → BOOKED\` atomically on Stripe webhook with **idempotency key**!`,
      },
      {
        id: 'sd-hld-payment-system',
        title: 'Design a Payment System (Stripe / UPI — Ledger, Idempotency & Reconciliation)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=olfaBgJrUBI',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/payment-system',
          doc: 'https://stripe.com/blog/payment-api-design',
        },
        studyNote: `## Architecture Blueprint: Financial Payments (Zero Penny Lost!)
- **Golden Rules of Money Systems**:
  1. Store amounts as **integer minor units** (cents/paise + currency code) — NEVER floating-point!
  2. **Double-Entry Immutable Ledger** (append-only): Every transfer creates two balanced rows (\`DEBIT Buyer -₹500\`, \`CREDIT Merchant +₹500\`) inside one ACID transaction. Never \`UPDATE balance\` without a ledger trail; reversals are new compensating entries!
  3. **End-to-End Idempotency**: Client → Payment Service → External PSP (Stripe/NPCI) all share deterministic \`idempotency_key\` so retries **never double-charge**!
- **Async Payment Lifecycle**:
  - Persist \`PaymentOrder (NOT_STARTED → EXECUTING → SUCCESS | FAILED)\` in Postgres + **Transactional Outbox → Kafka** to call external PSP asynchronously (with exponential backoff + circuit breaker).
  - External PSP confirms via **signed Webhook** (verify HMAC signature + deduplicate!).
- **Reconciliation (Critical Real-World Signal!)**: Nightly automated settlement job compares internal Ledger against PSP/Bank settlement files and flags any mismatch immediately!`,
      },
      {
        id: 'sd-hld-ecommerce',
        title: 'Design an E-Commerce Platform (Amazon / Flipkart — Catalog, Cart & Order Saga)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=RuGY_1pap74',
          article: 'https://www.hellointerview.com/learn/system-design/in-the-wild/shopify-inventory-reservations',
          doc: 'https://www.youtube.com/watch?v=EpASu_1dUdE',
        },
        studyNote: `## Architecture Blueprint: Amazon / Flipkart
- **Split by Access Pattern (Microservice Boundaries)**:
  - **Product Catalog (Read-Heavy 1000:1)**: Document DB / Postgres + **CDN + Redis**; synced via **CDC → Elasticsearch** for faceted search & filters.
  - **Shopping Cart (High Availability)**: DynamoDB / Redis keyed by \`user_id\` (merges guest cart on login).
  - **Inventory & Order Checkout (Strong Consistency!)**:
    - Never decrement inventory when adding to cart! Reserve stock **at checkout** using atomic conditional update: \`UPDATE inventory SET available = available - :qty WHERE sku_id = :id AND available >= :qty\`.
    - Coordinate **Order → Reserve Inventory → Charge Payment → Notify Shipping** using an **Orchestrated Saga** (or Temporal) with idempotent steps and compensating \`ReleaseInventory\` on payment failure!
- **Real-World Insight (Shopify)**: Moved flash-sale inventory reservations from Redis back to MySQL with row-level reservations for strict durability and zero oversells.`,
      },
      {
        id: 'sd-hld-top-k',
        title: 'Design Real-Time Top-K Heavy Hitters & Global Gaming Leaderboard',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=y-tA2NW4LNY',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/top-k',
          doc: 'https://www.youtube.com/watch?v=kx-XDoPjoHw',
        },
        studyNote: `## Two Distinct Top-K Architectures (Know Which One Applies!)
### Case 1: Global Gaming Leaderboard (Exact Scores & User Rank, ~5M–50M players)
- **Redis Sorted Set (\`ZSET\`)**:
  - \`ZINCRBY leaderboard 100 user_42\` → \`O(log N)\`
  - \`ZREVRANGE leaderboard 0 9 WITHSCORES\` → Top 10 in <1 ms!
  - \`ZREVRANK leaderboard user_42\` → Exact rank of any user in \`O(log N)\`!
- **Scaling past 1 Redis node**: Shard by **score range** (e.g., \`0–1000\`, \`1001–5000\`, \`5000+\`) OR hash-shard + scatter-gather top-K across shards (merging \`S × K\` elements!).

### Case 2: Streaming Heavy Hitters (Top-K Trending Videos / Searches in Last Hour, 1M events/sec)
- **Fast Path (Approximate, Low Latency)**: Kafka → **Flink** tumbling windows using **Count-Min Sketch + Min-Heap(K)** per partition → merge top-K across partitions every 10s into Redis!
- **Accurate Path (Exact, Billing/Charts)**: Partition Kafka by \`video_id\`, aggregate exact counts per minute in Flink/ClickHouse, keep global Top-K heap!`,
      },
      {
        id: 'sd-hld-ad-click',
        title: 'Design a Real-Time Ad Click Aggregator (Kafka + Flink + OLAP)',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 10 & Ch. 11: Stream Aggregation, Watermarks, Deduplication & Reconciliation',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Zcv_899yqhI',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/ad-click-aggregator',
          doc: 'https://www.youtube.com/watch?v=6TroztUV3f8',
        },
        studyNote: `## Architecture Blueprint: Ad Click Aggregator (100k+ Clicks/Sec, Billing-Accurate!)
\`\`\`text
Ad Click ─▶ Edge Redirect Service (302 + Emit ClickEvent) ─▶ Kafka (key = ad_id)
                                                                 │
                  ┌──────────────────────────────────────────────┴───────────────────┐
                  ▼ (Real-Time Path: <1 min latency)                                 ▼ (Batch Reconciliation: Exact!)
       Apache Flink (Dedup + 1-min Event-Time Tumbling Windows)                 S3 Data Lake (Parquet)
                  │ (Watermark handles late events)                                  │
                  ▼                                                                  ▼
         OLAP Store (ClickHouse / Druid / Pinot) ◀── Hourly Spark Exact Recompute ───┘
\`\`\`
### 4 Staff-Level Deep Dives
1. **Click Fraud & Deduplication**: Embed a signed one-time \`impression_id\` in the ad URL; Flink deduplicates duplicate clicks within a 10-min state window (backed by RocksDB).
2. **Hot Ad Skew**: A Super Bowl ad slams 1 Kafka partition → **two-stage aggregation** (Stage 1: salt \`ad_id#0..9\` and pre-aggregate in parallel; Stage 2: sum the 10 partial counts!).
3. **Event Time + Watermarks**: Aggregate by click timestamp (not arrival time) so network delays don't corrupt minute buckets.
4. **Lambda / Reconciliation**: Run hourly Spark batch job over raw S3 click logs to reconcile billing reports with 100% accuracy!`,
      },
    ],
  },
  {
    id: 'sd-14-production-mocks',
    title: '14 · Production Architecture, Security & Timed Mock Drills',
    videoUrl: 'https://www.youtube.com/watch?v=lTAcCNbJ7KE',
    problems: [
      {
        id: 'sd-microservices-monolith',
        title: 'Microservices vs Modular Monolith & Strangler Fig Migration',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=lTAcCNbJ7KE',
          article: 'https://martinfowler.com/articles/microservices.html',
          doc: 'https://martinfowler.com/bliki/StranglerFigApplication.html',
        },
        studyNote: `## Never Blindly Propose 20 Microservices on Day One!
- **Modular Monolith**: Start here for small teams/new products! Clean internal module boundaries, fast local function calls, single ACID database, trivial debugging and deployment.
- **When Microservices Actually Pay Off**:
  1. Independent scaling (e.g., GPU video transcoding vs lightweight auth API).
  2. Large orgs (50+ engineers) needing independent deploy cadences and team ownership.
  3. Fault isolation (crashing Recommendations won't take down Checkout).
- **Hidden Costs of Microservices**: Network latency, partial failures, distributed tracing, Saga transactions, versioning, and operational overhead!
- **Strangler Fig Pattern**: Migrate a legacy monolith incrementally by placing an **API Gateway/Router** in front and peeling off one bounded context (e.g. Notifications → Payments → Catalog) at a time with zero big-bang rewrite!`,
      },
      {
        id: 'sd-auth-security',
        title: 'Auth & Web Security: Sessions vs JWT, OAuth 2.0 / OIDC & Password Hashing',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=uj_4vxm9u90',
          article: 'https://oauth.net/2/',
          doc: 'https://www.youtube.com/watch?v=zt8Cocdy15c',
        },
        studyNote: `## Auth & Security Essentials for Every System Design Round
### Stateful Sessions vs Stateless JWT
- **Session Cookie + Redis**: Easy instant revocation (delete key on logout/breach), small cookie, requires 1 fast Redis lookup per request.
- **JWT (Signed Header.Payload.Signature)**: Zero DB lookup on verification (great for stateless edge gateways), **hard to revoke before expiry!**
  - *Best Practice*: Short-lived **Access JWT (15 min)** + revocable **Refresh Token** stored in DB/Redis + \`HttpOnly; Secure; SameSite=Lax\` cookies!

### OAuth 2.0 (Authorization) & OIDC (Authentication)
- **Authorization Code + PKCE**: User authenticates with Identity Provider (Google) → redirects back with short-lived \`code\` → backend exchanges \`code + secret\` directly for tokens (tokens never leak in browser URL!).

### Security Checklist to Drop Naturally in Interviews
- **Passwords**: Slow salted hashing (**Argon2id** or **bcrypt**) — NEVER MD5/SHA-256!
- **Transport & Storage**: TLS 1.3 in transit, KMS-managed AES-256 encryption at rest.
- **Common Attacks**: Parameterized queries (SQLi), CSP + output escaping (XSS), CSRF tokens / SameSite cookies, Rate Limiting + WAF (DDoS/brute force).`,
      },
      {
        id: 'sd-observability',
        title: 'Observability: Logs, Golden Signals Metrics & Distributed Tracing (OpenTelemetry)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=x-0gZiR2yqg',
          article: 'https://opentelemetry.io/docs/concepts/observability-primer/',
          doc: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/metrics-monitoring',
        },
        studyNote: `## The 3 Pillars of Production Observability
1. **Metrics (Aggregated Numbers — "WHAT is broken?")**:
   - **4 Golden Signals (Google SRE)**: **Latency** (\`p50/p95/p99\`), **Traffic** (QPS), **Errors** (5xx rate), **Saturation** (CPU, RAM, DB pool, Kafka consumer lag).
2. **Structured Logs (Discrete Events — "WHY did this request fail?")**:
   - Emit JSON logs with \`trace_id\`, \`user_id\`, \`error_code\` (scrub PII/tokens!) → centralized index (ELK / Loki).
3. **Distributed Tracing (Request Journey — "WHERE is the latency?")**:
   - Inspired by **Google Dapper** / **OpenTelemetry**: Gateway injects a unique \`traceparent\` (\`trace_id\`) header propagated across every gRPC/HTTP/Kafka hop; each service emits **Spans** showing exact millisecond waterfall across 10 microservices!
   - **Sampling**: Trace 100% of errors & slow requests (**tail-based sampling**), and ~1–5% of healthy traffic to keep storage affordable.`,
      },
      {
        id: 'sd-realworld-architectures',
        title: 'Real-World Engineering Case Studies: Discord, Slack & Shopify',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=CheTuMvFXwc',
          article: 'https://discord.com/blog/how-discord-stores-trillions-of-messages',
          doc: 'https://slack.engineering/real-time-messaging/',
        },
        studyNote: `## Citing Real Production Stories Wins Interviews Immediately!
1. **Discord — Storing Trillions of Messages (MongoDB → Cassandra → ScyllaDB)**:
   - Partitioned by \`(channel_id, 10-day_bucket)\` so hot channels don't grow unbounded partitions.
   - Hit JVM GC pauses + hot-partition read storms on Cassandra → migrated to **ScyllaDB (C++, zero GC)** + added **Rust Request Coalescing Data Services** (deduping 100k concurrent reads of the same announcement into 1 DB query!).
2. **Shopify — Flash-Sale Inventory Reservations**:
   - Learned that Redis-only reservations risk overselling on failover/eviction → moved critical inventory reservations to **sharded MySQL** with strict ACID locking and async reconciliation.
3. **Slack — Real-Time Messaging Architecture**:
   - Separates stateful **Gateway Servers** (edge WebSocket termination), **Channel Servers** (in-memory room fan-out), and **Admin/Presence Servers** so reconnect storms after an outage don't crush the database.`,
      },
      {
        id: 'sd-mock-drill-1',
        title: 'Timed Mock Drill 1 (Placement SDE-1): URL Shortener HLD + Parking Lot LLD',
        difficulty: 'Practice',
        links: {
          youtube: 'https://www.youtube.com/watch?v=1zyra7yh0ZE',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/how-to-prepare',
        },
        studyNote: `## Timed Placement Simulation #1 (Open Pacer AI → "Run a Mock Interview"!)
Simulate a realistic **campus SDE-1 / New-Grad interview** (45 min total):

### Part A — HLD Warm-Up (25 min): Design a Custom URL Shortener
- **Target**: 50M new URLs/month, 100:1 read/write, custom aliases, expiration, and click analytics.
- **Self-Check Rubric**:
  - Did you size QPS, 5-year storage, and Redis RAM cleanly?
  - Did you compare Counter-Range Base62 vs Hashing + collision handling?
  - Did you justify \`301\` vs \`302\` redirect and async analytics via Kafka?

### Part B — LLD Machine Coding (20 min): Multi-Floor Parking Lot
- **Self-Check Rubric**: Clean entity separation, Strategy for spot allocation & pricing, and thread-safe spot claiming without locking the entire garage!
- **Pro Tip**: Click **Ask Pacer** → **Run a Mock Interview** to have Pacer interview you turn-by-turn and score your answers!`,
      },
      {
        id: 'sd-mock-drill-2',
        title: 'Timed Mock Drill 2 (Product Co): WhatsApp HLD + BookMyShow Concurrency LLD',
        difficulty: 'Practice',
        links: {
          youtube: 'https://www.youtube.com/watch?v=RuGY_1pap74',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/problem-breakdowns',
        },
        studyNote: `## Timed Placement Simulation #2 (Flipkart / Swiggy / Atlassian / Amazon Bar)
### Part A — HLD (25 min): Design WhatsApp / Real-Time Chat
- **Probing Follow-Ups to nail**:
  - How do 2 users on different WebSocket Gateways exchange messages?
  - How do you guarantee strict per-chat message ordering and handle offline push notifications?
  - How do you partition Cassandra/ScyllaDB so 5-year-old group chats stay fast?

### Part B — LLD Concurrency (20 min): Design BookMyShow Seat Booking
- **Probing Follow-Ups to nail**:
  - Distinguish \`Seat\` vs \`ShowSeat\`.
  - Prevent two users from double-booking seats \`[A1, A2]\` AND prevent deadlock when User 1 picks \`[A1, A2]\` and User 2 picks \`[A2, A1]\`!
  - Handle 10-minute seat hold expiration cleanly without zombie locks!
- Launch **Pacer AI → Run a Mock Interview** to get live probing follow-ups and a scored debrief.`,
      },
      {
        id: 'sd-mock-drill-3',
        title: 'Timed Mock Drill 3 (FAANG Bar-Raiser): Ticketmaster / Uber + Capacity Math Rapid-Fire',
        difficulty: 'Practice',
        links: {
          youtube: 'https://www.youtube.com/watch?v=o8nSXW-B7Rw',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery',
        },
        studyNote: `## Timed Placement Simulation #3 (Google / Meta / Uber / Stripe Bar-Raiser)
### Challenge 1 — Rapid-Fire Estimation (5 min)
Without a calculator, estimate QPS, storage, and shard counts for:
1. 10M DAU uploading 2 photos/day (500 KB each) — 5-year S3 storage & ingress bandwidth?
2. 5M active drivers pinging 100 bytes every 4 sec — write QPS & Redis RAM?

### Challenge 2 — High-Contention System (40 min): Pick Ticketmaster OR Uber
- Defend every bottleneck using **DDIA principles**:
  - Replication lag & consistency models (CP vs AP, Linearizability vs Eventual).
  - Contention & locking (Virtual waiting room, atomic conditional SQL, fencing tokens).
  - Failure modes (What happens when a cache shard, Kafka broker, or payment webhook fails?).
- Launch **Pacer AI → Run a Mock Interview** and ask Pacer to play a tough Staff-level interviewer!`,
      },
    ],
  },
];
