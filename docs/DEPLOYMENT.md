# Deployment Guide

Codexus MMS runs as a single service that serves both the web application and the API. It can run on a laptop for training, on a server in head office, or in any cloud.

## Requirements

* Docker 24 or newer, or Node.js 20 or newer
* 1 CPU core and 1 GB memory handle a typical institution of several thousand clients
* A domain name and TLS certificate for production use

## Docker

```bash
cp .env.example .env        # then edit JWT_SECRET
docker compose up --build
```

The database is stored in the `mms_data` volume. On first start the container creates the demo institution. For a clean production start, see "Going live" below.

## Without Docker

```bash
npm run setup
npm run build
npm run seed     # optional demo data
npm start
```

Set environment variables in your process manager (for example systemd or PM2).

## Environment variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | 4000 | HTTP port |
| `JWT_SECRET` | development value | Secret used to sign sessions. Always change in production. |
| `JWT_EXPIRY` | 12h | Session length |
| `DB_FILE` | `server/data/mms.db` | Database file location |
| `BUSINESS_DATE` | today | Freeze the business date for training environments |

## Going live

1. Set a long random `JWT_SECRET`.
2. Start with an empty database: delete the demo database file, start the service, then create your administrator account directly or run the seed and immediately replace the demo users, products and branches.
3. Sign in as administrator and set the institution name, licence number and policy limits in **Settings**.
4. Create branches, users, loan products and centers.
5. Put the service behind a reverse proxy (Nginx, Caddy or a cloud load balancer) with HTTPS.
6. Schedule backups.

## Backups

The whole database is one file. Back it up while the service is running with the SQLite online backup command:

```bash
sqlite3 server/data/mms.db ".backup 'backup_$(date +%Y%m%d).db'"
```

Keep daily backups off site and test a restore every month.

## Updating

```bash
git pull
docker compose up --build
```

Schema changes are applied automatically at start up.

## Health check

`GET /api/health` returns `{"status":"ok"}` when the service and database are available. Use it for uptime monitoring.
