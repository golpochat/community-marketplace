# Abbreviations

> Living glossary for terms used in SellNearby docs, code, and ops notes.  
> Add a row when a new abbreviation shows up. Keep the table alphabetical. One line each.

| Abbreviation | Description |
|---|---|
| ACME | Certificate protocol used by Let's Encrypt to issue TLS certs |
| AI | Artificial intelligence; here, the seller Marketing Hub tools and credit packs |
| API | Application programming interface; the NestJS backend under `/api` |
| ARPU | Average revenue per user; seller spend on packs, slots, and featured placement |
| ASAP | As soon as possible |
| BEP | Break-even point; ops cash BEP means monthly platform fees cover lean burn (~€50–€100) |
| BTW2 | DSP application form for Back to Work Enterprise Allowance (self-employed) |
| BTWEA | Back to Work Enterprise Allowance; retain a tapering social welfare payment while starting a new business |
| CAC | Customer acquisition cost |
| CCU | Concurrent users; sessions generating API or WebSocket traffic |
| CDN | Content delivery network |
| CI | Continuous integration; lint, typecheck, and build on each change |
| CD | Continuous delivery; deploying a built image to an environment |
| CLI | Command-line interface |
| CNAME | DNS record that aliases one hostname to another |
| COGS | Cost of goods sold; direct cost of a sale, including AI model usage |
| ComReg | Commission for Communications Regulation; Irish regulator for SMS Sender IDs |
| CRO | Companies Registration Office; Irish company number used for business KYC |
| CORS | Cross-origin resource sharing; which browser origins may call the API |
| CPM | Cost per thousand ad impressions |
| CRUD | Create, read, update, delete |
| CSP | Content Security Policy; browser header that limits what a page may load |
| CSRF | Cross-site request forgery; blocked here with a double-submit cookie |
| CSS | Cascading Style Sheets |
| CSV | Comma-separated values; bulk paste format for outreach recipients and seller leads |
| CTA | Call to action; a button or link meant to be clicked |
| CTR | Click-through rate |
| DB | Database; PostgreSQL via Prisma |
| DKIM | DomainKeys Identified Mail; cryptographic signature that email came from our domain |
| DNS | Domain Name System |
| DO | DigitalOcean |
| DPO | Data protection officer |
| DPIA | Data protection impact assessment (GDPR) |
| DSP | Department of Social Protection; administers BTWEA via Intreo |
| E2E | End-to-end test of a full user flow |
| EEA | European Economic Area |
| EKS | Amazon Elastic Kubernetes Service |
| ERD | Entity-relationship diagram of the database |
| ESG | Enterprise Support Grant; DSP start-up grant (up to €2,500) available after BTWEA approval |
| EU | European Union |
| EUR | Euro; catalog and checkout currency |
| FAQ | Frequently asked questions |
| FB | Facebook, including Facebook Marketplace |
| FCM | Firebase Cloud Messaging; push notifications (stubbed in the pilot) |
| FIFO | First in, first out; oldest item is handled first |
| FK | Foreign key |
| FR | Functional requirement (what the product must do) |
| GA4 | Google Analytics 4 |
| GDPR | General Data Protection Regulation |
| GKE | Google Kubernetes Engine |
| GMV | Gross merchandise value; card sales volume, not platform revenue |
| GSC | Google Search Console |
| GTM | Go-to-market; how the pilot is sold, starting with the Dublin concierge wedge |
| HEX | Hexadecimal color code |
| HPA | Horizontal Pod Autoscaler; Kubernetes scaling by load |
| HTML | HyperText Markup Language |
| HTTP | Hypertext Transfer Protocol |
| HTTPS | HTTP over TLS |
| ID | Identifier |
| ICO | Windows icon file; the favicon container at `/favicon.ico` |
| Intreo | DSP public employment service; Employment Personal Advisers handle BTWEA suitability and claims |
| IP | Internet Protocol address |
| JPEG | Joint Photographic Experts Group image format; preferred verification and listing photo type |
| JPG | Common file extension alias for JPEG; browsers may send MIME `image/jpg` |
| JSON | JavaScript Object Notation |
| JWT | JSON Web Token; short-lived access token |
| K8s | Kubernetes |
| LDC | Local Development Company / Partnership; provides BTWEA business-plan support and Enterprise Officer recommendation |
| LEO | Local Enterprise Office; optional mentoring and micro-enterprise grants (not the BTWEA approval path) |
| KPI | Key performance indicator |
| KYC | Know your customer; identity checks, including Stripe Connect |
| LLM | Large language model; the AI Marketing Hub text backend |
| MAU | Monthly active users |
| MIME | Multipurpose Internet Mail Extensions; browser `Content-Type` / `file.type` for uploads |
| MVP | Minimum viable product |
| NFR | Non-functional requirement (speed, uptime, security, and similar) |
| NCT | National Car Test; Irish vehicle roadworthiness cert; expiry stored as month/year |
| OG | Open Graph; tags that control link previews |
| OTP | One-time password |
| OVH | Host of the pilot VPS |
| OWASP | Open Worldwide Application Security Project; the Top 10 is the security baseline |
| P0 | Priority 0; broken flow, fix or workaround within 24 hours |
| P1 | Priority 1; ship now, or a confusing UX fix in the next deploy |
| P2 | Priority 2; strengthen next, or a feature request for the backlog |
| P3 | Priority 3; new content or listings needed |
| P4 | Priority 4; long-term or competitive head terms |
| PaaS | Platform as a service (Railway, Render, Fly, and similar) |
| PCI | Payment Card Industry; card data stays on Stripe (SAQ A) |
| PDF | Portable Document Format |
| PHV | Plug-in hybrid vehicle; the Toyota Prius PHV model |
| PII | Personally identifiable information |
| PK | Primary key |
| PNG | Portable Network Graphics image format |
| PR | Pull request |
| PWA | Progressive web app; installable web client |
| QA | Quality assurance |
| R2 | Cloudflare R2; object storage for listing and profile images |
| RBAC | Role-based access control; permission codes, not only role names |
| REST | Representational state transfer; the HTTP API style |
| ROI | Return on investment |
| ROPA | Record of processing activities (GDPR) |
| RPO | Recovery point objective; how much data loss is acceptable |
| RTO | Recovery time objective; how fast service must be restored |
| S3 | Amazon Simple Storage Service; R2 speaks the same API |
| SAQ | Self-assessment questionnaire; PCI SAQ A because we do not store card numbers |
| SEO | Search engine optimization |
| Sendmode | Intended IE SMS provider after ComReg SIDO; not wired while SMS OTP pilot mode is on |
| SES | Amazon Simple Email Service; optional transactional email adapter next to Brevo and SendGrid |
| Shop Shelf | Free live listing cap per storefront; over-cap uses Keep Live |
| SIDO | Sender ID Owner; ComReg registry role for a brand that sends SMS |
| SKU | Stock-keeping unit; a priced product such as a boost, featured slot, or credit pack |
| SLA | Service-level agreement; uptime or response-time promise |
| SLO | Service-level objective; internal latency or reliability target (e.g. NFR-P1) |
| SMS | Short message service |
| SPF | Sender Policy Framework; DNS record of which servers may send our email |
| SRE | Site reliability engineering |
| SSH | Secure Shell; remote login to the VPS |
| SSL | Older name for transport encryption; we use TLS |
| SSR | Server-side rendering |
| STEA | Short-Term Enterprise Allowance; Jobseeker's Benefit replacement while starting a business (max ~9 months) |
| SYOB | Start Your Own Business course; usually required by the LDC for BTWEA applicants |
| TBD | To be decided |
| TLS | Transport Layer Security |
| TR1 | Revenue registration form for sole traders commencing self-employment |
| TTL | Time to live; how long a cache entry or token stays valid |
| UI | User interface |
| UGC | User-generated content; listings and other member-written pages |
| URL | Uniform resource locator |
| USD | US dollar |
| UUID | Universally unique identifier |
| UX | User experience |
| VAT | Value-added tax |
| VPS | Virtual private server; pilot runs Docker Compose on an OVH VPS |
| WCAG | Web Content Accessibility Guidelines; target is Level AA |
| WebP | Google image format used for compressed listing and profile photos |
| WS | WebSocket; real-time chat delivery |
| XSS | Cross-site scripting |
