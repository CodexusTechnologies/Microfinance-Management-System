# Codexus MMS User Guide

This guide explains the daily work in Codexus MMS for every role. Screens are shown in the [README](../README.md#product-tour-with-screenshots).

## Roles at a glance

| Role | Main work |
| :--- | :--- |
| Administrator | Products, users, branches, settings, end of day, write offs. Holds every permission. |
| Branch Manager | Approves or rejects applications, disburses, manages centers, reviews complaints and audit trail for the branch. |
| Credit Officer | Registers clients, forms groups, prepares loan applications, runs center meetings and collects payments. |
| Cashier | Disburses approved loans, receives payments, handles savings deposits and withdrawals. |
| Auditor | Read access to every branch, the audit trail and complaints. |

Branch staff only see clients, loans and reports of their own branch. Administrators and auditors see the whole institution and can filter by branch.

## Changing the language

Use the English, සිංහල and தமிழ் switch in the top bar. Your choice is remembered on that computer.

## Credit officer

### Register a client

1. Open **Clients** and choose **Register client**.
2. Enter the NIC first. The system checks the format, fills in date of birth, age and gender, and warns you if the NIC is already registered.
3. Complete name, mobile number, address, district, DS and GN division.
4. Choose the branch, center and group. Leave center empty for individual clients.
5. Enter household income, expenses and monthly repayments to other lenders. Use the CRIB report for other lender information and record the CRIB report date and number of active facilities.
6. Set KYC to **Verified** once you have checked the original documents.
7. Choose the client's preferred language. The loan agreement and SMS will use it.

Clients must be at least 18 years old.

### Prepare a loan application

1. Open **New Application**, or choose **New loan** on a client profile.
2. Select the product. The allowed amount and number of installments appear under each field.
3. Enter amount, installments and purpose. Products that require a guarantor ask for the guarantor's name and NIC.
4. Read the live result:
   * The four boxes show the installment, total interest, fees and the effective annual rate.
   * A green message means the price is within the regulatory cap. A red message means the loan is not allowed.
   * The appraisal panel scores the client and lists any concerns for the credit committee.
5. Choose **Submit for approval**.

Think carefully before submitting an application with flags such as a high debt service ratio or negative disposable income. Responsible lending protects the client and the institution.

### Run a center meeting

1. Open **Collection Sheet**, select the center and the meeting date.
2. Print the sheet before the meeting. Members sign against their name.
3. At the meeting, collect and correct the **Collected** amounts where a member paid more or less.
4. Choose **Post**. Every payment gets its own receipt number and the client receives an SMS receipt.

### Follow up arrears

Open **Arrears and Recovery**. Loans are ranked by days past due with a suggested next step. Always follow the fair collection rules: no harassment, no visits at unreasonable hours, and never pressure group members to pay for another member.

## Branch manager

### Approve or reject

1. Open **Loans** and the **Awaiting approval** tab.
2. Open the application and review the **Appraisal** tab and the client profile.
3. Choose **Approve**, or **Reject** with a reason.

You cannot approve an application you created yourself.

### Disburse

Approved loans appear under **Ready to disburse**. Open the loan and choose **Disburse**. The repayment schedule is generated from the disbursement date, a compulsory savings account is opened if the product requires one, and the client receives an SMS. The person who approved a loan cannot disburse it.

### Manage centers

Open **Centers and Groups** to create centers, assign officers and add groups. Select a center to see its groups and members.

### Complaints

Every complaint has a reference number. Harassment and recovery conduct complaints are high priority automatically. Update the status as you investigate and record the outcome when you resolve it.

## Cashier

### Receive a payment

1. Open the loan (search in **Loans**).
2. Choose **Receive payment**. The next installment is filled in.
3. Select the channel (cash, center, bank or mobile) and enter a reference for bank or mobile payments.
4. Choose **Post payment**. The screen shows the receipt number and how the payment was split between late fee, interest and principal.

### Savings

Open **Savings**, select the account to open its passbook, and choose **Deposit** or **Withdraw**. Compulsory savings cannot be withdrawn while the client has an active loan.

## Administrator

### Loan products

Open **Loan Products**. When you save a product, the system tests it at the shortest and the longest term with all fees. If the effective annual rate is above the cap, the product is rejected with the reason.

### Policy settings

Open **Settings** to change:

* Maximum effective annual rate (default 35%)
* Maximum debt service ratio (default 40%)
* Maximum number of concurrent lenders (default 3)
* Active loans per client with your institution (default 1)
* Provisioning rates for each ageing bucket
* SMS gateway

### End of day

Choose **Run end of day** in Settings once each evening. It applies the product late fee to installments that are overdue beyond the grace period.

### Users

Open **Users and Roles** to create staff accounts, assign a role and branch, reset passwords and disable leavers.

## Auditor

* **Audit Trail** lists every sign in, change, approval, disbursement and payment with the user and network address.
* **Regulatory Return** and **Reports** can be printed or saved as PDF from the browser.
* **Reports** offers the CRIB submission file as a CSV download.
