# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# Two images from one build, both listening on port 8080: the docs (apps/docs) served by unprivileged
# nginx, the default target, and the MCP server (@nyxwire/cli) at /mcp, the `mcp` target.
# deploy/kubernetes is a Kustomize base for both.
#
#   docker build --build-arg SITE_URL=https://nyxwire.example.com -t nyxwire .
#   docker run --rm -p 8080:8080 nyxwire
#   docker build --target mcp -t nyxwire-mcp .
#   docker run --rm -p 8080:8080 nyxwire-mcp

# The build output is JavaScript and static files, so the build stages always run on the build
# machine's platform: a multi-platform build compiles once, and only the runtime stages differ per
# target platform.
FROM --platform=$BUILDPLATFORM node:26-trixie-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 AS build
ENV CI=true ASTRO_TELEMETRY_DISABLED=1
WORKDIR /repo

# Node 25 and later ship without Corepack: install the pnpm version pinned in packageManager.
COPY package.json ./
RUN npm install --global "$(node -p "require('./package.json').packageManager.split('+')[0]")"

# Install from the manifests alone, so a source change reuses this layer. Not `pnpm fetch`: the
# install after it writes command shims without the hoisted packages on NODE_PATH, which is where
# the docs build finds the native binding of Astro's Markdown renderer.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --parents packages/*/package.json apps/*/package.json ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store

COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps ./apps
RUN pnpm build

# The MCP server's files: @nyxwire/cli with its production dependencies alone, at the path the mcp
# stage runs them from.
FROM build AS mcp-files
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter @nyxwire/cli deploy --prod --store-dir /pnpm/store /app

FROM build AS docs
# The public URL of the docs, for their sitemap and canonical links. Unset or empty, the docs are
# built for https://nyxwire.dissidence.ovh.
ARG SITE_URL
RUN pnpm --filter docs build

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS mcp
LABEL org.opencontainers.image.title="Nyxwire MCP server" \
      org.opencontainers.image.description="The Nyxwire docs over the Model Context Protocol, at /mcp" \
      org.opencontainers.image.url="https://github.com/fmauNeko/nyxwire" \
      org.opencontainers.image.source="https://github.com/fmauNeko/nyxwire" \
      org.opencontainers.image.licenses="MIT"
COPY --from=mcp-files /app /app
USER node
EXPOSE 8080
CMD ["node", "/app/dist/cli.js", "mcp", "--http", "--host", "0.0.0.0"]

FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
LABEL org.opencontainers.image.title="Nyxwire docs" \
      org.opencontainers.image.description="The Nyxwire design system documentation site" \
      org.opencontainers.image.url="https://github.com/fmauNeko/nyxwire" \
      org.opencontainers.image.source="https://github.com/fmauNeko/nyxwire" \
      org.opencontainers.image.licenses="MIT"
# The entrypoint's config helpers have nothing to do here and cannot write a read-only root
# filesystem anyway; keep their notices out of the logs.
ENV NGINX_ENTRYPOINT_QUIET_LOGS=1
COPY --chmod=644 deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=docs /repo/apps/docs/dist /usr/share/nginx/nyxwire
