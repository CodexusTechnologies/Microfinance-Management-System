<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding/codexus_logo_dark.png">
    <img src="branding/codexus_logo_light.png" alt="Codexus Technologies" width="420">
  </picture>
</p>

<h1 align="center">Codexus MMS</h1>
<p align="center"><b>The Microfinance Management System built for responsible growth.</b><br>
Group and individual lending, savings, center collections, arrears, compliance and analytics in one secure platform.<br>
Designed in Sri Lanka, around the Microfinance and Credit Regulatory Authority Act, No. 9 of 2026.</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-020181">
  <img alt="Node" src="https://img.shields.io/badge/Node.js-22-00a7c2">
  <img alt="React" src="https://img.shields.io/badge/React-18-020181">
  <img alt="Languages" src="https://img.shields.io/badge/Sinhala%20%C2%B7%20Tamil%20%C2%B7%20English-trilingual-00a7c2">
  <img alt="Rate cap" src="https://img.shields.io/badge/rate%20cap%20engine-35%25%20EAR-0f9d6b">
</p>

<p align="center"><img src="docs/images/banner.png" alt="Codexus MMS" width="100%"></p>

## Contents

* [Why Codexus MMS](#why-codexus-mms)
* [At a glance](#at-a-glance)
* [Product tour with screenshots](#product-tour-with-screenshots)
* [Complete feature list](#complete-feature-list)
* [Built for Sri Lankan regulation](#built-for-sri-lankan-regulation)
* [The loan engine explained](#the-loan-engine-explained)
* [Security and internal controls](#security-and-internal-controls)
* [Architecture and technology](#architecture-and-technology)
* [Quick start](#quick-start)
* [Project structure](#project-structure)
* [Documentation](#documentation)
* [Roadmap](#roadmap)
* [About Codexus Technologies](#about-codexus-technologies)

## Why Codexus MMS

Microfinance changes lives when it is done well, and it traps families in debt when it is done badly. Sri Lanka learned this the hard way. The new Microfinance and Credit Regulatory Authority Act now requires every lender to price fairly, disclose clearly, lend responsibly and treat borrowers with dignity.

Most microfinance software was built for a world without those rules. **Codexus MMS was built for this one.** Our vision is to become the most trusted and the most widely used microfinance management system in the world, starting with the institutions that serve Sri Lanka's villages.

**Five reasons institutions choose Codexus MMS**

1. **Compliance is built in, not bolted on.** The system calculates the true effective annual rate of every loan, including all fees, and refuses to create any product or loan above the regulatory cap. You cannot breach the 35% cap by accident.
2. **Responsible lending on every application.** Each application is scored live for debt service ratio, disposable income, number of lenders (including CRIB data) and KYC status, before it ever reaches the credit committee.
3. **Made for the field.** Centers, groups and a printable center collection sheet that posts an entire meeting's payments in one click, with an individual receipt and SMS for every member.
4. **Speaks your clients' language.** The full staff interface switches between Sinhala, Tamil and English, and clients receive SMS in their preferred language.
5. **Board level insight from day one.** PAR ageing, provisioning, collection efficiency, operational self sufficiency, officer productivity, outreach and a ready to print regulatory return.

## At a glance

| | |
| :--- | :--- |
| **Modules** | 20 integrated modules from client onboarding to regulatory returns |
| **Lending** | Group and individual, flat and reducing balance, weekly, fortnightly and monthly |
| **Compliance** | Effective rate cap engine, complaints register, audit trail, MCRA return, CRIB export |
| **Risk** | Live appraisal score, PAR1, PAR30, PAR90, provisioning by ageing bucket |
| **Controls** | Five roles, branch data scoping, maker checker approval, segregation of duties |
| **Languages** | Sinhala, Tamil and English |
| **Deployment** | One container. Runs on a laptop, an office server or any cloud |
| **Setup time** | Under five minutes with Docker, including a full demo institution |

## Product tour with screenshots

All screenshots below are taken from the live system running the included demo institution: 6 branches across 6 provinces, 18 village centers, 180 clients and twelve months of lending history.

### 1. Secure sign in

Branded sign in with rate limited authentication and demo accounts for every role.

<img src="docs/screenshots/01_login.png" alt="Sign in" width="100%">

### 2. Executive dashboard

The whole institution on one screen: gross loan portfolio, active borrowers, share of women clients, PAR30, collection efficiency, savings, pipeline, operational self sufficiency and open complaints. Charts show twelve months of disbursements against collections, the portfolio mix by product, PAR ageing, and a branch league table that flags branches to watch.

<img src="docs/screenshots/02_dashboard.png" alt="Dashboard" width="100%">

### 3. Clients

Every borrower with NIC verified identity, branch, center and group, livelihood, household income and KYC status. Search by name, NIC, client number or phone.

<img src="docs/screenshots/03_clients.png" alt="Clients" width="100%">

### 4. Client profile

A 360 degree view: identity, household cash flow, external debt service ratio, CRIB status, savings, complaints and full loan history with repayment progress.

<img src="docs/screenshots/04_client_profile.png" alt="Client profile" width="100%">

### 5. Centers and groups

Village centers with meeting day, time and credit officer. Each center holds joint liability groups of five members.

<img src="docs/screenshots/05_centers.png" alt="Centers and groups" width="100%">

### 6. Smart client registration

Type a Sri Lankan NIC and the system validates it, works out the date of birth, age and gender automatically, and blocks duplicate registrations. Old (9 digit with V or X) and new (12 digit) formats are both supported.

<img src="docs/screenshots/06_new_client.png" alt="New client with NIC validation" width="100%">

### 7. Loan portfolio

Every loan from application to closure, with effective annual rate, outstanding balance, days late and risk score. Tabs for awaiting approval, ready to disburse, active, closed and rejected.

<img src="docs/screenshots/07_loans.png" alt="Loans" width="100%">

### 8. Loan application with live responsible lending appraisal

As the officer types, the system shows the installment, total interest, fees, the true effective annual rate and whether it is within the cap. On the right, the appraisal engine scores the client from 0 to 100, grades A to D, and lists any over indebtedness flags for the credit committee.

<img src="docs/screenshots/08_loan_application.png" alt="Loan application" width="100%">

### 9. Loan account

Repayment progress, outstanding balance, arrears, pricing, the full installment schedule, payment history with receipts, the original appraisal, and the approval trail. Approve, reject, disburse and receive payment from one screen.

<img src="docs/screenshots/09_loan_detail.png" alt="Loan detail" width="100%">

### 10. Center collection sheet

Choose a center and a meeting date. The sheet lists every member, their installment, any arrears and the amount due today. Print it for the meeting, then post all collections in one click.

<img src="docs/screenshots/10_collection_sheet.png" alt="Collection sheet" width="100%">

### 11. Savings

Compulsory savings collected with installments (locked while a loan is active) and voluntary savings, with a full passbook per account.

<img src="docs/screenshots/11_savings.png" alt="Savings" width="100%">

### 12. Arrears and recovery

Portfolio at risk by ageing bucket with provisions, and every late loan ranked by days past due with the next recovery step under a fair collection code.

<img src="docs/screenshots/12_arrears.png" alt="Arrears" width="100%">

### 13. Loan products with compliance check

Configure rate, method, frequency, amounts, terms, fees, late fees, grace days, compulsory savings and guarantor rules. Each product shows its effective annual rate against the cap. A non compliant product cannot be saved.

<img src="docs/screenshots/13_products.png" alt="Loan products" width="100%">

### 14. Loan calculator and cost of credit disclosure

Shows clients and staff the real cost of any loan. In this example a "20% flat" weekly loan with fees turns out to cost more than 35% a year, and the system explains why it will not be allowed.

<img src="docs/screenshots/14_calculator.png" alt="Loan calculator" width="100%">

### 15. Reports and analytics

Loan loss provisioning by ageing bucket, credit officer productivity with PAR30, outreach by district (all clients and women clients), livelihoods financed, and a one click CRIB submission file.

<img src="docs/screenshots/15_reports.png" alt="Reports" width="100%">

### 16. Regulatory return

A printable return for the Microfinance and Credit Regulatory Authority: portfolio, women borrowers, PAR, non performing loans, provisions, pricing against the cap, savings and complaints by category.

<img src="docs/screenshots/16_regulatory_return.png" alt="Regulatory return" width="100%">

### 17. Complaints register

A formal grievance process. Harassment and recovery conduct complaints are automatically high priority. Track status, age and outcome of every case.

<img src="docs/screenshots/17_complaints.png" alt="Complaints" width="100%">

### 18. Audit trail

Every sign in, change, approval, disbursement and payment is recorded with user, role, time, details and network address.

<img src="docs/screenshots/18_audit_trail.png" alt="Audit trail" width="100%">

### 19. Trilingual SMS outbox

Disbursement notices and payment receipts are generated automatically in Sinhala, Tamil or English according to each client's preference.

<img src="docs/screenshots/19_sms_outbox.png" alt="SMS outbox" width="100%">

### 20. Branches

The branch network with clients, centers, active loans and staff per branch.

<img src="docs/screenshots/20_branches.png" alt="Branches" width="100%">

### 21. Users and roles

Every staff account with role, branch, last sign in and status, followed by a full permission matrix showing exactly what each of the five roles can do. Staff only see data for their own branch.

<img src="docs/screenshots/21_users_roles.png" alt="Users and roles" width="100%">

### 22. Settings

Institution profile, licence, the effective rate cap, maximum debt service ratio, maximum number of lenders, provisioning rates and SMS gateway. End of day processing applies late fees after the grace period.

<img src="docs/screenshots/22_settings.png" alt="Settings" width="100%">

### 23. Full Sinhala and Tamil interface

Staff switch the whole navigation and key labels to Sinhala or Tamil with one click.

<p>
<img src="docs/screenshots/23_sinhala_interface.png" alt="Sinhala interface" width="49%">
<img src="docs/screenshots/24_tamil_interface.png" alt="Tamil interface" width="49%">
</p>

### 24. Works on phones and tablets

The whole system adapts to any screen. On phones the menu slides in from the side, forms stack into one column, and wide tables scroll sideways without hiding any column. Field officers can use it at the center meeting on a tablet or phone.

<img src="docs/screenshots/25_mobile.png" alt="Codexus MMS on a phone" width="100%">

## Complete feature list

### Client management
* Client registration with Sri Lankan NIC validation, automatic date of birth, age and gender
* Duplicate NIC protection across the whole institution
* Sri Lankan mobile number validation
* District, Divisional Secretariat and Grama Niladhari division
* Household income, expenses, dependents and welfare (Samurdhi or Aswesuma) status
* CRIB report date and active facilities with other lenders
* KYC workflow (pending, verified, rejected) and client status (active, inactive, blacklisted)
* Preferred language for agreements and SMS

### Group lending
* Centers with village, GN division, meeting day, time and assigned officer
* Joint liability groups with leaders
* Center collection sheet: print, collect, post in bulk with individual receipts

### Loan products
* Group or individual methodology
* Flat or reducing balance interest
* Weekly, fortnightly or monthly repayment
* Minimum and maximum amount and term
* Processing fee, insurance premium, late fee, grace days
* Compulsory savings and guarantor requirement
* Automatic compliance test against the effective rate cap at the shortest and longest term

### Loan lifecycle
* Application with live quote and appraisal
* Approval or rejection with reasons (maker checker enforced)
* Disbursement by a different user than the approver (segregation of duties)
* Automatic repayment schedule, compulsory savings account and SMS
* Payment allocation: late fee, then interest, then principal, oldest installment first
* Cash, center, bank and mobile money channels with references
* Automatic closure when fully repaid, write off for administrators
* End of day processing for late fees

### Responsible lending appraisal
* Debt service ratio including other lenders
* Disposable household income after the new installment
* Number of active credit facilities including CRIB data
* Internal concurrent loan limit
* Score from 0 to 100, grade A to D, recommendation (approve, review, decline or reduce)
* Flags explained in plain language for the credit committee

### Savings
* Compulsory, voluntary and fixed accounts
* Deposits and withdrawals with running balance passbook
* Compulsory savings locked while a loan is active

### Portfolio quality and finance
* PAR1, PAR30, PAR90 and ageing buckets (current, 1 to 30, 31 to 60, 61 to 90, 91 to 180, over 180 days)
* Configurable provisioning rates and total provision required
* Collection efficiency for the current month
* Operational self sufficiency
* Arrears list with recommended next recovery step

### Reports
* Executive dashboard with charts
* Branch performance league table
* Credit officer productivity
* Outreach by district and gender, livelihoods financed, welfare beneficiaries
* Regulatory return for the MCRA
* CRIB style CSV submission file

### Compliance and governance
* Effective annual rate cap enforcement on products and loans
* Complaints register with categories aligned to the Act
* Immutable audit trail
* Role based access for Administrator, Branch Manager, Credit Officer, Cashier and Auditor
* Branch level data scoping

### Communication and experience
* Sinhala, Tamil and English staff interface
* Trilingual SMS templates with a gateway ready outbox
* Printable loan accounts, collection sheets and regulatory returns
* Fully responsive layout for desktops, laptops, tablets and phones, tested at nine screen widths

## Built for Sri Lankan regulation

| Requirement | Codexus MMS |
| :--- | :--- |
| Maximum 35% effective annual rate inclusive of all charges (CBSL directions) | Rate engine computes the effective annual rate from real cash flows including fees and blocks anything above the cap |
| Clear disclosure of interest, fees and conditions (MCRA Act 2026) | Every quote shows installment, total interest, fees, net amount received, nominal APR and effective annual rate |
| Agreements in the borrower's preferred language | Preferred language on every client, trilingual SMS and interface |
| No harassment, intimidation or misleading conduct | Complaints categories for harassment, recovery conduct and disclosure, automatic high priority, conduct guidance on the arrears screen |
| Formal complaints procedure | Complaints register with reference numbers, ageing and outcomes, reported in the regulatory return |
| Authority may inspect records | Immutable audit trail and printable reports |
| Responsible lending and over indebtedness | Debt service ratio, disposable income, multiple lender and CRIB checks on every application |
| Credit information sharing | CRIB report tracking per client and CRIB style submission file |

A full summary of the research behind these features is in [docs/RESEARCH.md](docs/RESEARCH.md).

## The loan engine explained

A loan of **Rs. 100,000** over **52 weekly installments** at **20% flat** with a **2% processing fee** and **0.5% insurance** looks cheap. Codexus MMS works out what the client really pays:

| Measure | Value |
| :--- | :--- |
| Weekly installment | Rs. 2,307.70 |
| Total interest | Rs. 20,000 |
| Fees deducted at disbursement | Rs. 2,500 |
| Money in the client's hand | Rs. 97,500 |
| Nominal APR (from cash flows) | 42.37% |
| **Effective annual rate** | **52.50%, far above the 35% cap, so the loan is blocked** |

The engine solves for the internal rate of return of the client's actual cash flows, then compounds it to an annual rate. The same calculation runs on every product, every application and every report. Unit tests in `server/test` prove the schedule and rate maths.

## Security and internal controls

* Passwords hashed with bcrypt, never stored in plain text
* Signed JSON Web Tokens with expiry
* Account lock for five minutes after five failed sign in attempts
* Secure HTTP headers through Helmet
* Role based permissions on every API route
* Branch level data scoping for branch staff
* Maker checker: the creator of an application cannot approve it
* Segregation of duties: the approver cannot disburse
* Every financial posting runs inside a database transaction
* Complete audit trail of user actions with network address

## Architecture and technology

<img src="docs/images/architecture.png" alt="Architecture" width="100%">

| Layer | Technology |
| :--- | :--- |
| Web application | React 18, React Router, Recharts, Lucide icons, Vite |
| Typography | Plus Jakarta Sans with Noto Sans Sinhala and Noto Sans Tamil |
| API | Node.js 22, Express, JSON Web Tokens, Helmet |
| Database | SQLite in WAL mode (zero administration, single file backup) |
| Tests | Node.js built in test runner |
| Delivery | Docker and Docker Compose, GitHub Actions CI |

## Quick start

### Option 1: Docker (recommended)

```bash
git clone https://github.com/CodexusTechnologies/Microfinance-Management-System.git
cd Microfinance-Management-System
cp .env.example .env
docker compose up --build
```

Open **http://localhost:4000**. The demo institution is created automatically on first start.

### Option 2: Node.js

Requires Node.js 20 or newer.

```bash
npm run setup     # install server and web app
npm run seed      # create the demo institution
npm run build     # build the web app
npm start         # start on http://localhost:4000
```

For development with hot reload run `npm run dev:api` and `npm run dev:web` in two terminals, then open http://localhost:5173.

### Demo accounts

| Role | Username | Password |
| :--- | :--- | :--- |
| Administrator | admin | Admin@123 |
| Branch Manager | manager.kurunegala | Manager@123 |
| Credit Officer | officer1.kurunegala | Officer@123 |
| Cashier | cashier.kurunegala | Cashier@123 |
| Auditor | auditor | Auditor@123 |

Other branches follow the same pattern: anuradhapura, batticaloa, jaffna, matara and badulla.

Change every password and set a strong `JWT_SECRET` before going live.

## Project structure

| Folder | What it contains |
| :--- | :--- |
| `branding/` | Codexus logo files (light, dark and mark) |
| `client/public/` | Logos and favicon served by the web app |
| `client/src/components/` | Layout and shared UI components |
| `client/src/pages/` | One file per module |
| `client/src/i18n.js` | Sinhala, Tamil and English labels |
| `client/src/styles.css` | Codexus design system |
| `server/src/lib/` | Loan engine, NIC parser and loan service |
| `server/src/middleware/` | Authentication and role checks |
| `server/src/routes/` | REST API endpoints |
| `server/src/db.js` | Database schema and default settings |
| `server/src/seed.js` | Demo institution generator |
| `server/src/index.js` | Application entry point |
| `server/test/` | Unit tests for the loan engine and NIC parser |
| `docs/screenshots/` | Product screenshots |
| `docs/images/` | Banner and architecture diagram |
| `docs/*.md` | Research, user guide, API reference and deployment guide |
| `Dockerfile`, `docker-compose.yml` | Container delivery |
| `.github/workflows/ci.yml` | Automated tests and build |

## Documentation

* [User guide](docs/USER_GUIDE.md): daily work for officers, cashiers, managers and auditors
* [API reference](docs/API.md): every endpoint for integrations
* [Deployment guide](docs/DEPLOYMENT.md): installation, backups and going live
* [Research](docs/RESEARCH.md): how microfinance works and how it works in Sri Lanka

## Roadmap

* Android field officer app with offline collection and sync
* Digital loan agreements generated in Sinhala, Tamil and English
* Live SMS gateway connectors for Sri Lankan operators
* Direct CRIB enquiry integration
* LankaPay and mobile wallet repayments
* General ledger and trial balance with chart of accounts
* PostgreSQL option for very large institutions
* Credit scoring model trained on repayment history

## About Codexus Technologies

Codexus MMS is designed and built by **Codexus Technologies**. We build software that helps financial institutions grow while protecting the people they serve.

To request a live demonstration, a deployment for your institution, or a customised edition, contact Codexus Technologies through [our GitHub organisation](https://github.com/CodexusTechnologies).

<p align="center"><img src="branding/codexus_mark.png" alt="Codexus" width="64"><br><sub>© 2026 Codexus Technologies. All rights reserved.</sub></p>
