# Steam Messaging Gateway

Simple HTTP gateway for sending Steam chat messages.

## Setup

```bash
cp .env.example .env
# Edit .env with your Steam credentials and recipient Steam64 ID
```

## Run Locally

```bash
bun install
bun run dev
```

## Run with Docker

```bash
docker build -t steam-messaging-gateway .
docker run -p 3001:3001 --env-file .env steam-messaging-gateway
```

## API

### Health Check

```bash
GET /health
```

Response:
```json
{
  "ready": true,
  "message": "Ready",
  "loginAttempts": 0,
  "timestamp": "2025-12-29T18:00:00.000Z",
  "uptime": 123.45,
  "steamId": "76561198...",
  "limitations": null
}
```

### Submit Auth Code

```bash
POST /auth
Content-Type: application/json

{
  "code": "XXXXX"
}
```

Response:
```json
{
  "success": true,
  "message": "Code submitted, waiting for login"
}
```

### Send Message

```bash
POST /send
Content-Type: application/json

{
  "message": "Hello from OpenCode!"
}
```

Response:
```json
{
  "success": true,
  "message": "Message sent",
  "recipient": "76561198...",
  "timestamp": "2025-12-29T18:00:00.000Z"
}
```

## Environment Variables

- `STEAM_USERNAME` - Steam account username
- `STEAM_PASSWORD` - Steam account password
- `RECIPIENT_ID` - Steam64 ID of message recipient
- `PORT` - HTTP server port (default: 3001)
- `DEBUG` - Set to `true` for verbose logging

## Steam Guard Setup

This service requires Steam Guard authentication on first login.

### First Login Process

1. Start the service: `bun run dev`
2. Check the logs - you'll see a message like:
   ```
   Steam Guard required: Email code needed (gmail.com)
   Submit code via POST /auth with {"code": "XXXXX"}
   ```
3. Check your email for the Steam Guard code
4. Submit it via the API:
   ```bash
   curl -X POST http://localhost:3001/auth \
     -H "Content-Type: application/json" \
     -d '{"code": "XXXXX"}'
   ```
5. The service will complete login

### Mobile Authenticator

If using Steam Mobile Authenticator instead of email:

1. You'll see: `Steam Guard required: Mobile authenticator code needed`
2. Get the code from your Steam Mobile app
3. Submit via the same `/auth` endpoint
4. Note: These codes expire every 30 seconds

### Session Persistence

Once authenticated, the service saves your login session in the `sentry` file:
- No auth codes needed on subsequent restarts
- Sessions last for weeks/months
- Delete the `sentry` file to force re-authentication

## Troubleshooting

### Connection Issues

The service uses TCP protocol to avoid TLS certificate issues with Bun's fetch implementation. If you see WebSocket connection errors, make sure the service is configured to use TCP (this is the default).
