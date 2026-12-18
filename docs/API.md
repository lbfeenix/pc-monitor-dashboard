# API Documentation

REST API documentation for PC Monitor Dashboard.

## Base URL

```
http://localhost:8790
```

## Authentication

All endpoints require `X-Auth` header with password.

```http
X-Auth: your-password
```

## Endpoints

### GET `/status`

Returns current system information.

#### Request

```http
GET /status HTTP/1.1
Host: localhost:8790
X-Auth: your-password
Content-Type: application/json
```

#### Response

**Status:** `200 OK`

```json
{
  "hostname": "DESKTOP-PC",
  "osCaption": "Microsoft Windows 11 Pro",
  "timestamp": "2026-02-16T12:34:56.789Z",
  "timestampServer": "2026-02-16T12:34:57.012Z",
  "data": {
    "cpu": {
      "name": "Intel Core i7-10700K",
      "usage": 45.2,
      "temp": 55,
      "cores": 8,
      "threads": 16,
      "speed": 3800
    },
    "ram": {
      "used": 8589934592,
      "total": 17179869184,
      "available": 8589934592,
      "percent": 50.0
    },
    "gpu": [
      {
        "name": "NVIDIA GeForce RTX 3080",
        "temp": 65,
        "usage": 80,
        "memory": {
          "used": 8192,
          "total": 10240
        }
      }
    ],
    "disk": [
      {
        "name": "C:",
        "label": "System",
        "used": 214748364800,
        "total": 536870912000,
        "free": 322122547200,
        "percent": 40.0,
        "type": "SSD"
      },
      {
        "name": "D:",
        "label": "Data",
        "used": 1099511627776,
        "total": 2199023255552,
        "free": 1099511627776,
        "percent": 50.0,
        "type": "HDD"
      }
    ],
    "network": {
      "sent": 1048576000,
      "received": 5242880000,
      "speed": 1000
    }
  }
}
```

#### Error Responses

**401 Unauthorized**
```json
{
  "error": "Invalid authentication"
}
```

**500 Internal Server Error**
```json
{
  "error": "Failed to collect system data",
  "details": "specific error message"
}
```

### POST `/config`

Sets data update interval on server.

#### Request

```http
POST /config HTTP/1.1
Host: localhost:8790
X-Auth: your-password
Content-Type: application/json

{
  "intervalSecondsDynamic": 5
}
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| interval | number | Yes | Update interval in seconds (1-60) |

#### Response

**Status:** `200 OK`

```json
{
  "success": true,
  "intervalSecondsDynamic": 5,
  "message": "Update interval set to 5 seconds"
}
```

#### Error Responses

**400 Bad Request**
```json
{
  "error": "Invalid interval",
  "details": "Interval must be between 1 and 60 seconds"
}
```

**401 Unauthorized**
```json
{
  "error": "Invalid authentication"
}
```

## Data Types

### CPU Object
```typescript
{
  name: string;          // CPU model name
  usage: number;         // CPU usage percentage (0-100)
  temp?: number;         // Temperature in Celsius (optional)
  cores: number;         // Physical cores
  threads: number;       // Logical processors
  speed: number;         // Current speed in MHz
}
```

### RAM Object
```typescript
{
  used: number;          // Used memory in bytes
  total: number;         // Total memory in bytes
  available: number;     // Available memory in bytes
  percent: number;       // Usage percentage (0-100)
}
```

### GPU Object
```typescript
{
  name: string;          // GPU model name
  temp: number;          // Temperature in Celsius
  usage: number;         // GPU usage percentage (0-100)
  memory: {
    used: number;        // Used VRAM in MB
    total: number;       // Total VRAM in MB
  }
}
```

### Disk Object
```typescript
{
  name: string;          // Drive letter (e.g., "C:")
  label: string;         // Volume label
  used: number;          // Used space in bytes
  total: number;         // Total space in bytes
  free: number;          // Free space in bytes
  percent: number;       // Usage percentage (0-100)
  type: string;          // Drive type (SSD/HDD/Removable)
}
```

### Network Object
```typescript
{
  sent: number;          // Total bytes sent
  received: number;      // Total bytes received
  speed: number;         // Link speed in Mbps
}
```

## CORS

For development, CORS is enabled for all origins.

For production, set specific origin in server:

```powershell
$AllowedOrigin = "https://your-dashboard.com"
```

## Rate Limiting

Rate limiting is currently not implemented.

For production we recommend:
- Max 60 requests per minute per IP
- Exponential backoff on errors

## Versioning

API is currently without version (v1 implicitly).

Future versions will be available at:
```
/v2/status
```

## Examples

### cURL

```bash
# Get status
curl -H "X-Auth: your-password" \
     -H "Content-Type: application/json" \
     http://localhost:8790/status

# Update interval
curl -X POST \
     -H "X-Auth: your-password" \
     -H "Content-Type: application/json" \
     -d '{"intervalSecondsDynamic": 5}' \
     http://localhost:8790/config
```

### PowerShell

```powershell
# Get status
$headers = @{
    "X-Auth" = "your-password"
    "Content-Type" = "application/json"
}
Invoke-RestMethod -Uri "http://localhost:8790/status" -Headers $headers

# Update interval
$body = @{ intervalSecondsDynamic = 5 } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:8790/config" `
                  -Method Post `
                  -Headers $headers `
                  -Body $body
```

### Browser dashboard API

The local dashboard server manages agent credentials. Obtain client definitions with `GET /api/config` and use the client index to call monitoring endpoints. All dashboard API requests include the `X-Dashboard-Request` header.

```javascript
const headers = { 'X-Dashboard-Request': '1' };
const response = await fetch('/api/clients/0/status', { headers });
const data = await response.json();

await fetch('/api/clients/0/config', {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify({ intervalSecondsDynamic: 5 })
});
```

## Best Practices

1. **Cache data on client** - Minimize number of requests
2. **Use update interval** - Server can set preferred interval
3. **Implement retry logic** - Exponential backoff on errors
4. **Cache static data** - Hostname, OS info doesn't change often
5. **Reasonable limits** - Don't call API more frequently than needed

## Schema

Complete TypeScript types are available in `client/src/components/Monitor.tsx`.
