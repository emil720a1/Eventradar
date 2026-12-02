FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/eventradar-api ./cmd/api

FROM alpine:3.21
RUN addgroup -S app && adduser -S -G app app && mkdir -p /data && chown app:app /data
COPY --from=build /out/eventradar-api /usr/local/bin/eventradar-api
USER app
EXPOSE 8080
ENV API_ADDR=:8080 DATABASE_DSN=file:/data/eventradar.db?_pragma=journal_mode(WAL)&_pragma=foreign_keys(1)
ENTRYPOINT ["/usr/local/bin/eventradar-api"]
