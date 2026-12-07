FROM node:26-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:stable-alpine-slim AS runner
COPY --from=builder /app/dist/client/ /usr/share/nginx/html/

EXPOSE 80
