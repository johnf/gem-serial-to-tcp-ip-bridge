FROM node:22-alpine AS builder

RUN apk add --no-cache python3 make g++ linux-headers

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

COPY src/ ./src/

FROM node:22-alpine

#RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY --from=builder /app/package.json /app/pnpm-lock.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src

ENV SERIAL_PORT=/dev/ttyUSB0
ENV BAUD_RATE=115200
ENV TCP_HOST=homeassistant.local
ENV TCP_PORT=8000

CMD ["node", "src/index.mts"]
