FROM node:26-slim AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM nginx:stable-alpine-slim AS runner
COPY --from=builder /app/dist/client/ /usr/share/nginx/html/

EXPOSE 80
