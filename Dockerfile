# syntax=docker/dockerfile:1.7

# =============================================================================
# Case And Pillow — Production Multi-Stage Dockerfile (Next.js 15 Standalone)
#
# The same image runs:
#   - Web server:          node server.js
#   - DB migrations:       node scripts/migrate.mjs
#   - Explicit DB seeding: node scripts/seed.mjs
#   - Admin creation:      node scripts/create-admin.mjs
# =============================================================================

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# -----------------------------------------------------------------------------
# Stage 1: Install dependencies
# -----------------------------------------------------------------------------
FROM base AS deps
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Stage 2: Build Next.js standalone bundle + ensure CLI script deps are bundled
# -----------------------------------------------------------------------------
FROM base AS builder
RUN apk add --no-cache libc6-compat
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Ensure optional directories exist so COPY in runner stage never fails
RUN mkdir -p public db/migrations scripts

ENV NODE_ENV=production
RUN npm run build

# Guarantee that `pg` (and all of its transitive dependencies) are present inside
# `.next/standalone/node_modules` so one-off migration/seed/admin tasks work
# identically from the same runtime image even if Next.js output tracing omits
# any CLI-only dependency.
RUN node <<'EOF'
const fs = require("node:fs");
const path = require("node:path");
const srcRoot = "/app/node_modules";
const dstRoot = "/app/.next/standalone/node_modules";
const visited = new Set();

function copyPkg(pkgName) {
  if (visited.has(pkgName)) return;
  visited.add(pkgName);
  const srcDir = path.join(srcRoot, pkgName);
  if (!fs.existsSync(srcDir)) return;
  const dstDir = path.join(dstRoot, pkgName);
  if (!fs.existsSync(dstDir)) {
    fs.mkdirSync(path.dirname(dstDir), { recursive: true });
    fs.cpSync(srcDir, dstDir, { recursive: true, dereference: true });
  }
  const pkgJsonPath = path.join(srcDir, "package.json");
  if (!fs.existsSync(pkgJsonPath)) return;
  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
  for (const dep of Object.keys(pkgJson.dependencies || {})) {
    copyPkg(dep);
  }
}

for (const pkg of ["pg", "bcryptjs"]) {
  copyPkg(pkg);
}
EOF

# -----------------------------------------------------------------------------
# Stage 3: Minimal non-root production runtime image
# -----------------------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_EXTRA_CA_CERTS=/etc/ssl/certs/rds-global-bundle.pem

# Install CA certificates + AWS RDS global CA bundle so PostgreSQL TLS
# connections with `?sslmode=require` verify cleanly against RDS PostgreSQL 16.
RUN apk add --no-cache ca-certificates \
    && wget -qO /etc/ssl/certs/rds-global-bundle.pem \
       https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
    && chmod 0644 /etc/ssl/certs/rds-global-bundle.pem \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/db/migrations ./db/migrations
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
