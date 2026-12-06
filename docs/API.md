# Codexus MMS API Reference

All endpoints are under `/api`. Requests and responses use JSON. Every endpoint except `/api/health` and `/api/auth/login` needs the header:

```
Authorization: Bearer <token>
```

Errors return an HTTP status with `{ "error": "message" }`. Permission errors return 403. Branch staff only receive data for their own branch.

## Authentication

| Method | Path | Description |
| :--- | :--- | :--- |
| POST | `/auth/login` | Body `{ username, password }`. Returns `{ token, user }`. Five failed attempts lock the account for five minutes. |
| GET | `/auth/me` | Current user |
| POST | `/auth/change-password` | Body `{ current, next }` |
| GET | `/health` | Service status, no token needed |

## Clients

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/clients?q=&center_id=` | List and search clients |
| GET | `/clients/:id` | Profile with loans, savings and complaints |
| GET | `/clients/nic/:nic` | Validate a Sri Lankan NIC, return date of birth, gender, age and any existing client |
| POST | `/clients` | Register a client (Manager, Officer) |
| PUT | `/clients/:id` | Update a client (Manager, Officer) |

## Loan products

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/products` | Products with effective annual rate and compliance flag |
| POST | `/products` | Create (Administrator). Rejected if above the rate cap. |
| PUT | `/products/:id` | Update (Administrator) |
| POST | `/products/calculate` | Body `{ amount, term, annualRate, method, frequency, processingFeePct, insuranceFeePct }`. Returns schedule and cost of credit. |

## Loans

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/loans?status=&q=` | List loans with live position for active loans |
| GET | `/loans/:id` | Loan with schedule, payments, appraisal and position |
| POST | `/loans/preview` | Body `{ client_id, product_id, amount, term }`. Returns quote and appraisal without saving. |
| POST | `/loans` | Submit an application (Manager, Officer) |
| POST | `/loans/:id/decision` | Body `{ decision: "APPROVE" or "REJECT", reason }` (Manager) |
| POST | `/loans/:id/disburse` | Body `{ date }` optional (Manager, Cashier) |
| POST | `/loans/:id/repay` | Body `{ amount, channel, reference, date }` (Manager, Cashier, Officer). Returns receipt and allocation. |
| POST | `/loans/:id/write-off` | Administrator |
| GET | `/loans/collections/sheet?center_id=&date=` | Center collection sheet |
| POST | `/loans/collections/post` | Body `{ center_id, date, entries: [{ loan_id, amount }] }` |
| POST | `/loans/eod/run` | End of day late fee processing (Administrator) |

Loan statuses: `SUBMITTED`, `APPROVED`, `REJECTED`, `ACTIVE`, `CLOSED`, `WRITTEN_OFF`.

## Savings

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/savings` | Accounts |
| GET | `/savings/:id` | Account with passbook |
| POST | `/savings` | Body `{ client_id, type, annual_rate }` |
| POST | `/savings/:id/transactions` | Body `{ type: "DEPOSIT" or "WITHDRAWAL", amount, reference }` |

## Complaints

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/complaints` | Register with age in days |
| POST | `/complaints` | Body `{ client_id, category, channel, description, priority }` |
| PUT | `/complaints/:id` | Body `{ status, resolution, assigned_to }` (Manager, Auditor) |

Categories: `HARASSMENT`, `DISCLOSURE`, `RECOVERY_CONDUCT`, `OVERCHARGING`, `SERVICE`, `DATA_PRIVACY`, `OTHER`.

## Reports

| Method | Path | Description |
| :--- | :--- | :--- |
| GET | `/reports/dashboard` | KPIs, twelve month trend, PAR buckets, branch and product breakdown |
| GET | `/reports/arrears` | Loans in arrears ranked by days past due |
| GET | `/reports/par` | PAR ageing with provisions |
| GET | `/reports/officers` | Credit officer productivity |
| GET | `/reports/outreach` | Clients by district, livelihood and welfare status |
| GET | `/reports/regulatory` | Regulatory return data |
| GET | `/reports/crib-export` | CRIB style CSV file |

## Administration

| Method | Path | Description |
| :--- | :--- | :--- |
| GET, POST, PUT | `/admin/branches` | Branch network |
| GET, POST | `/admin/centers` | Centers |
| GET, POST | `/admin/groups?center_id=` | Groups |
| GET, POST, PUT | `/admin/users` | Users |
| GET, PUT | `/admin/settings` | Institution settings and policy limits |
| GET | `/admin/audit?limit=` | Audit trail (Manager, Auditor) |
| GET | `/admin/notifications` | SMS outbox |

## Example

```bash
TOKEN=$(curl -s http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}' | jq -r .token)

curl -s http://localhost:4000/api/reports/dashboard -H "Authorization: Bearer $TOKEN" | jq .kpis
```
