# Microfinance Research: How It Works and How It Works in Sri Lanka

This document records the research that shaped Codexus MMS. Every major feature in the system traces back to a finding below.

## 1. How microfinance works

Microfinance delivers small loans, savings and insurance to people who are outside the reach of commercial banks: micro entrepreneurs, farmers, home based workers and low income households. Most clients have no collateral and no formal credit history, so microfinance institutions (MFIs) replace collateral with other mechanisms.

### 1.1 Lending methodologies

| Methodology | How it works | Typical in Sri Lanka |
| :--- | :--- | :--- |
| Group lending (joint liability) | Five members form a group. Several groups form a center that meets weekly in the village with a credit officer. Peers screen each other and share responsibility for repayment. | Yes, the dominant model for first cycle women borrowers |
| Individual lending | A larger loan is appraised on the household cash flow of one client, often supported by a guarantor. | Yes, for graduating clients and small enterprises |
| Village banking and savings groups | Communities pool savings and lend among themselves. | Samurdhi banks, Thrift and Credit Cooperative Societies |

### 1.2 The loan lifecycle

1. **Client onboarding and KYC.** Identity verification (in Sri Lanka, the National Identity Card), household profile and business assessment.
2. **Group formation and training.** Compulsory group training before the first loan.
3. **Application and appraisal.** Income, expenses, existing debts and a credit bureau check.
4. **Approval.** A credit committee or branch manager decides, separated from the officer who prepared the file.
5. **Disbursement.** Cash, bank transfer or mobile money, with fees deducted upfront.
6. **Repayment.** Weekly, fortnightly or monthly installments, usually collected at the center meeting.
7. **Arrears management and recovery.** Follow up from the first missed installment.
8. **Closure and repeat loan.** Good clients graduate to larger loans.

### 1.3 How performance is measured

The global industry (CGAP, the SEEP Network Microfinance Financial Reporting Standards, MIX) agrees on a core set of indicators. Codexus MMS calculates all of them automatically.

| Indicator | Meaning |
| :--- | :--- |
| Gross loan portfolio | Outstanding principal of all active loans |
| PAR30 (portfolio at risk over 30 days) | Outstanding principal of loans with any installment more than 30 days late, divided by the gross portfolio. The most widely used measure of loan quality. |
| PAR1, PAR90 | Early warning and non performing views of the same idea |
| Collection efficiency | Amount collected against amount that fell due |
| Operational self sufficiency (OSS) | Operating income divided by operating expenses plus loan loss provisions. Above 100% means the MFI covers its costs. |
| Loan loss provisioning | Reserve set aside by ageing bucket of overdue loans |
| Outreach | Number of active borrowers, share of women, rural reach, average loan size |

### 1.4 The pricing problem: flat rates hide the true cost

Many MFIs quote a flat rate, where interest is charged on the original amount for the whole term even though the client repays principal every week. Combined with upfront processing and insurance fees, a "20% flat" weekly loan has a true effective annual rate far above 35%. Responsible pricing requires calculating the effective annual rate from the actual cash flows (an internal rate of return), including all fees. Codexus MMS does exactly that for every product and every loan.

## 2. Microfinance in Sri Lanka

### 2.1 Who provides microfinance

Sri Lanka has a crowded and varied sector: licensed commercial and specialised banks, Licensed Finance Companies, Licensed Microfinance Companies, Co operative Rural Banks, Thrift and Credit Cooperative Societies, Samurdhi (Divineguma) community banks, NGO microfinance organisations, and a large informal money lending market. Many borrowers needed only their NIC to obtain a loan, which made multiple borrowing easy.

### 2.2 The over indebtedness crisis

From around 2017 the sector faced a serious social crisis. Research and media reports from the Northern, Eastern, North Central and Uva provinces described rural women caught in cycles of debt, borrowing from one lender to repay another, with some lenders charging effective rates far above legal norms and using aggressive recovery methods. Women affected by microfinance organised protests, and the government launched debt relief programmes for women in affected districts.

Lessons that directly shaped Codexus MMS:

* Lenders must check **total household debt**, including loans from other institutions, before lending.
* The **true price** of a loan must be calculated and disclosed, including fees.
* Recovery staff must follow a **fair collection code**, with no harassment and no pressure on group members to pay for others.
* Clients need a **formal complaints channel**.
* Agreements and communication must be in the **client's own language** (Sinhala or Tamil).

### 2.3 Interest rate caps

In December 2018 the Central Bank of Sri Lanka issued directions limiting the interest on microfinance loans by Licensed Finance Companies and Specialised Leasing Companies to **35% per annum, as an effective annual rate inclusive of all other charges**. Similar directions followed for Licensed Microfinance Companies. Codexus MMS uses 35% as the default cap and lets the institution change it in Settings if the regulator sets a new limit.

### 2.4 The new law: Microfinance and Credit Regulatory Authority Act, No. 9 of 2026

The Microfinance Act No. 6 of 2016 only covered deposit taking companies and left most lenders unregulated. After years of drafts, Parliament passed the Microfinance and Credit Regulatory Authority Bill on 4 March 2026. It was certified and came into force on 20 March 2026 as Act No. 9 of 2026, replacing the 2016 Act.

Key points relevant to software:

| Provision of the Act (as reported) | How Codexus MMS supports it |
| :--- | :--- |
| An independent Microfinance and Credit Regulatory Authority (MCRA) licenses and supervises money lenders and MFIs | Licence number and regulator stored in Settings and printed on the regulatory return |
| MFIs first hold a money lending licence, then a microfinance licence | Institution profile and regulatory return |
| Loan agreements must be simple, accurate and in the borrower's preferred language | Preferred language recorded for every client; trilingual SMS |
| Interest rates, fees and conditions must be clearly disclosed | Effective annual rate, nominal APR, fees and total cost of credit shown on every quote |
| The Authority can set maximum interest rates, fees and penalties | Configurable effective rate cap enforced on products and on every application |
| Prohibited practices include harassment, intimidation, misleading customers, signatures on blank documents and charging interest above the principal | Complaints register with harassment and recovery conduct categories, automatic high priority, conduct reminders on the arrears screen |
| Formal complaints procedures are required | Complaints register with reference numbers, ageing and resolution tracking |
| Outsourced debt collection needs approval; fair recovery methods | Structured recovery steps by days past due |
| Inspection of records, penalties for non compliance | Immutable audit trail of every action |
| Fit and proper rules for leadership | Role based access and segregation of duties |

### 2.5 Credit Information Bureau (CRIB)

The Credit Information Bureau of Sri Lanka collects credit data from regulated lenders. Commentators on the 2026 Act stressed the need to integrate credit bureau data with loan application systems to detect over indebtedness, earlier defaults and multiple borrowing. Codexus MMS records the CRIB report date and number of active facilities for every client, uses them in the appraisal score, and produces a CRIB style submission file.

### 2.6 Sri Lankan specifics built into the product

* **NIC parsing.** Old format (9 digits plus V or X) and new format (12 digits). Date of birth and gender are derived automatically (the day of year is offset by 500 for women), and duplicate NICs are blocked.
* **Mobile numbers.** Validation for Sri Lankan mobile numbers (07X XXXXXXX).
* **Administrative geography.** All 25 districts, 9 provinces, Divisional Secretariat and Grama Niladhari divisions.
* **Welfare status.** Samurdhi or Aswesuma beneficiary flag for social performance reporting.
* **Agricultural seasons.** An agriculture product designed around the Yala and Maha seasons.
* **Currency and formatting.** Sri Lankan Rupees with local number formatting.
* **Three languages.** Sinhala, Tamil and English interface and client SMS.

## 3. Sources

* [Microfinance and Credit Regulatory Authority Act, No. 9 of 2026 (Government Publications)](https://documents.gov.lk/view/acts/2026/3/09-2026_E.pdf)
* [Parliament of Sri Lanka: Speaker endorses the Microfinance and Credit Regulatory Authority Bill](https://www.parliament.lk/en/home/parliament-news/view/5116)
* [Daily FT: Microfinance and Credit Regulatory Authority Bill becomes law](https://www.ft.lk/front-page/Microfinance-and-Credit-Regulatory-Authority-Bill-becomes-law/44-789879)
* [Daily FT: A new era for microfinance and money lending in Sri Lanka](https://www.ft.lk/columns/A-new-era-for-microfinance-and-money-lending-in-Sri-Lanka/4-785554)
* [Daily FT: MCRA Act, 2026, aspirations, expectations and the road ahead](https://www.ft.lk/columns/MCRA-Act-2026-Aspirations-expectations-and-the-road-ahead/4-790612)
* [The Morning: Regulating microfinance or legitimising abuse?](https://www.themorning.lk/articles/GBwmS3SOAoOJYDjpUGGE)
* [Central Bank of Sri Lanka: Directions for microfinance institutions](https://www.cbsl.gov.lk/en/laws/directions-circulars-guidelines-for-micro-fianace-institutions)
* [CBSL Box 13, Requirement for regulating informal moneylending (Annual Report 2019)](https://www.cbsl.gov.lk/sites/default/files/cbslweb_documents/publications/annual_report/2019/en/13_Box_13.pdf)
* [OECD: Sri Lanka policy insights on microfinance](https://www.oecd.org/en/publications/bridging-the-finance-gap-for-women-entrepreneurs_75b52972-en/full-report/sri-lanka-policy-insights-on-microfinance_26433d79.html)
* [ADB: Over indebtedness in the microfinance sector in Sri Lanka](https://www.adb.org/sites/default/files/project-documents/49273/49273-001-tacr-en_9.pdf)
* [CGAP: Measuring results of microfinance institutions](https://cgap.org/sites/default/files/researches/documents/CGAP-Technical-Guide-Measuring-Results-of-Microfinance-Institutions-Minimum-Indicators-That-Donors-and-Investors-Should-Track-Jul-2009.pdf)
* [SEEP Network: Pocket guide to the Microfinance Financial Reporting Standards](https://findevgateway.org/sites/default/files/publications/files/mfg-en-toolkit-pocket-guide-to-the-microfinance-financial-reporting-standards-oct-2010.pdf)

This research summary is provided for product design purposes and is not legal advice. Institutions should confirm current regulatory requirements with the MCRA and their legal advisers.
