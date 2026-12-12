"""Generate BTWEA application DOCX pack for SellNearby."""

from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = Path(__file__).resolve().parent

APPLICANT = "Md Sujan Hossain"
BUSINESS = "SellNearby"
PPS_HINT = "3097546S"  # already on BTW2; included for pack consistency
ADDRESS = "28 Friars Land Crescent, Roebuck Road, Dublin 14, D14 X289"
START = "05 January 2027"
STRUCTURE = "Proposed sole trader (not yet registered / not currently trading)"
LAST_EMPLOYMENT_ENDED = "May 2023"
JA_FROM = "June 2023"
CURRENT_STATUS = (
    f"Last PAYE employment ended {LAST_EMPLOYMENT_ENDED}. "
    f"In receipt of Jobseeker's Allowance continuously since {JA_FROM} "
    "(well over the 9-month BTWEA qualifying period). "
    "No previous self-employment history (including no freelance self-employment). "
    "Not currently self-employed and not trading. "
    "Not registered with Revenue as self-employed for SellNearby. "
    "Will register and commence trading only after written BTWEA approval."
)


def set_narrow_margins(doc: Document) -> None:
    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.2)
        section.right_margin = Cm(2.2)


def style_doc(doc: Document) -> None:
    set_narrow_margins(doc)
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)
    style._element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")


def add_title(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(18)
    run.font.color.rgb = RGBColor(0x1A, 0x3A, 0x2A)


def add_subtitle(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.italic = True
    run.font.size = Pt(11)


def h1(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(0x1A, 0x3A, 0x2A)
    p.space_before = Pt(14)
    p.space_after = Pt(6)


def h2(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(12)
    p.space_before = Pt(10)
    p.space_after = Pt(4)


def body(doc: Document, text: str) -> None:
    p = doc.add_paragraph(text)
    p.paragraph_format.space_after = Pt(6)


def bullets(doc: Document, items: list[str]) -> None:
    for item in items:
        p = doc.add_paragraph(item, style="List Bullet")
        p.paragraph_format.space_after = Pt(2)


def table(doc: Document, headers: list[str], rows: list[list[str]], col_widths: list[float] | None = None):
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = "Table Grid"
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = h
        for p in hdr[i].paragraphs:
            for r in p.runs:
                r.bold = True
    for r_i, row in enumerate(rows):
        for c_i, val in enumerate(row):
            t.rows[r_i + 1].cells[c_i].text = val
    if col_widths:
        for row in t.rows:
            for i, w in enumerate(col_widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph()


def save_doc(doc: Document, path: Path) -> Path:
    """Overwrite a single file only — never write duplicate -updated copies."""
    doc.save(path)
    return path


# ---------------------------------------------------------------------------
# 1. Business plan
# ---------------------------------------------------------------------------

def build_business_plan() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, f"{BUSINESS} — Business Plan")
    add_subtitle(doc, "Back to Work Enterprise Allowance (BTWEA) application pack")
    add_subtitle(doc, f"Applicant: {APPLICANT}  |  Proposed start: {START}")
    body(doc, "")

    h1(doc, "1. Applicant and business summary")
    table(
        doc,
        ["Item", "Detail"],
        [
            ["Applicant name", APPLICANT],
            ["Address", ADDRESS],
            ["Business / trading name", BUSINESS],
            ["Current status", CURRENT_STATUS],
            ["Proposed legal structure", STRUCTURE],
            ["Proposed start date", START],
            ["Location of trading (once approved)", "Online platform (Ireland). Founder based in Dublin 14. Pilot focus: Dublin furniture / local goods."],
            ["Website", "https://sellnearby.ie"],
            ["Nature of business", "Local community marketplace software platform — buy/sell locally with optional card checkout, verification, messaging, and seller tools."],
        ],
    )

    h1(doc, "2. Business idea")
    body(
        doc,
        "SellNearby is a Dublin-first community marketplace that helps people buy and sell items safely in their local area. "
        "Unlike pure classifieds sites, SellNearby combines free listing and messaging with optional Stripe card checkout, "
        "seller verification, store pages, and paid visibility tools (boosts and featured listings).",
    )
    body(
        doc,
        "The business does not sell furniture or goods itself. It provides the software platform and payment rails. "
        "Revenue comes from (1) a seller platform fee on completed card sales and (2) optional platform services such as "
        "listing boosts, featured placement, store slots, and verification upgrades.",
    )
    h2(doc, "What the customer gets")
    bullets(
        doc,
        [
            "Buyers: local listings, chat, and optional card payment with receipt and a short review window on card purchases.",
            "Sellers: free listing core, verification, Stripe Connect payouts, storefronts, and optional paid visibility.",
            "Community angle: keep trades local; reduce scam risk versus off-platform cash-only deals.",
        ],
    )

    h1(doc, "3. Why this is a new enterprise")
    body(
        doc,
        f"SellNearby will be a new self-employed venture after BTWEA approval. Last PAYE job ended {LAST_EMPLOYMENT_ENDED}; "
        f"the applicant has been on Jobseeker's Allowance since {JA_FROM} and is not trading SellNearby commercially. "
        "The applicant has no previous self-employment or freelance self-employment history. "
        "SellNearby is a new marketplace business (own brand, product, and Irish trading activity), not a restart of any prior enterprise.",
    )

    h1(doc, "4. Relevant experience and training")
    bullets(
        doc,
        [
            "10+ years as a Senior Software Engineer / Full-Stack Developer (PAYE employment).",
            "Built web platforms, eCommerce systems, and marketplace-style applications in employed roles.",
            f"Jobseeker's Allowance since {JA_FROM}; last employment ended {LAST_EMPLOYMENT_ENDED} (Amharctech Ltd).",
            "Already built the SellNearby product (listings, chat, Stripe Connect, verification, monetisation SKUs, admin tools) while preparing to apply — not open commercial trading pending approval.",
            "No previous self-employment / freelance trading history.",
            "Will complete the Start Your Own Business (SYOB) course with the Local Development Company as required.",
        ],
    )

    h1(doc, "5. Market and customers")
    h2(doc, "Target market")
    bullets(
        doc,
        [
            "Primary: Dublin private sellers and small second-hand / furniture sellers who already use DoneDeal, Facebook Marketplace, or Instagram.",
            "Secondary: Dublin buyers who want a safer card option and receipt for higher-value local goods (furniture first).",
            "Wedge strategy: 3–5 serious furniture sellers per week via concierge onboarding (not national mass acquisition).",
        ],
    )
    h2(doc, "Competition (Ireland)")
    table(
        doc,
        ["Competitor", "Model", "SellNearby difference"],
        [
            ["DoneDeal / Adverts.ie", "Classifieds; paid ads / bumps; no sale commission", "Card checkout + verification + take-rate on completed card trades"],
            ["Facebook Marketplace", "Free listings; Meta ads; limited IE checkout", "Purpose-built local marketplace with Connect payouts and seller tools"],
            ["Gumtree.ie", "Classifieds attention model", "Transactional fee on card GMV + local trust features"],
        ],
    )
    h2(doc, "Displacement / market saturation")
    body(
        doc,
        "SellNearby does not replace local furniture shops or force sellers off existing sites. Year-1 go-to-market is "
        "explicit multi-homing: sellers keep DoneDeal/Facebook and add SellNearby as the safer card-pay option. "
        "The platform is software infrastructure, not a new physical shop competing for the same high street unit. "
        "National scale displacement of DoneDeal is not the Year-1 goal.",
    )

    h1(doc, "6. Marketing and sales plan")
    bullets(
        doc,
        [
            "Manual Dublin furniture outreach (Maps, walk-ins, DoneDeal, Facebook, Instagram, referrals).",
            "Concierge onboarding: help with verification, Connect, first listing, photos.",
            "Local flyers / community channels already prepared in product marketing materials.",
            "SEO for local intent pages over time; not relying on beating national classifieds traffic in Year 1.",
            "First successful card sale incentive for sellers (0% platform fee) to drive adoption.",
        ],
    )

    h1(doc, "7. Operations")
    bullets(
        doc,
        [
            "Proposed founder-operated sole trader after approval; no employees at start (JobsPlus not required initially).",
            "Once approved: online platform available 7 days; support during Irish business hours via email/chat.",
            "Hosting: OVH VPS; payments: Stripe Connect; email: Brevo (or equivalent); images: Cloudflare R2.",
            "Compliance: Privacy/GDPR, seller terms, Stripe KYC for payouts; no card data stored on our servers (PCI SAQ A pattern).",
            "Seasonality: year-round online marketplace; furniture demand exists all year (moves, upgrades, clear-outs).",
        ],
    )

    h1(doc, "8. Pricing and revenue model")
    table(
        doc,
        ["Stream", "How it works", "Notes"],
        [
            ["Marketplace fee (primary)", "Default 10% of listing price on successful card checkout; 8% for verified sellers", "~80%+ of Year-1 revenue by plan"],
            ["Visibility SKUs", "Boosts, featured listings (~€0.49–€9.99)", "Secondary until inventory grows"],
            ["Store / verification upgrades", "Optional paid upgrades", "Secondary"],
            ["Cash / meetup arranged in chat", "€0 platform fee", "Supported; not primary revenue"],
        ],
    )
    body(
        doc,
        "Buyer pays the listed price. Platform fee is deducted from the seller on card sales (same pattern as many "
        "transactional marketplaces). Cashback (~1.5% of eligible card GMV) is a platform cost, not income.",
    )

    h1(doc, "9. Start-up costs and funding")
    table(
        doc,
        ["Item", "Amount (EUR)", "Source"],
        [
            ["Product already built (sweat equity / prior spend)", "Significant (non-cash)", "Own time + prior tooling (~€9.6k historical cash build tools/hosting)"],
            ["Domain, SSL, branding, legal templates buffer", "400", "Own resources / ESG"],
            ["VPS hosting + backups (prepaid / buffer)", "300", "Own resources"],
            ["Email / SMS / object storage buffer", "250", "Own resources / ESG"],
            ["Stripe / payment setup & test purchases", "100", "Own resources"],
            ["Local marketing (flyers, outreach, small ads)", "800", "ESG / own"],
            ["Laptop peripherals / phone credit / admin", "400", "ESG / own"],
            ["Accountant / bookkeeping setup (Year 1)", "500", "ESG / own"],
            ["Contingency", "1,250", "Own / ESG"],
            ["Total indicative start-up envelope", "≈ 5,000", "Matches BTW2 start-up costs figure"],
        ],
    )
    body(
        doc,
        "Own resources invested to date: development time, hosting (€50–€100/month), and tooling. No bank loans. "
        "Enterprise Support Grant (ESG) up to €2,500 may be sought after BTWEA approval for eligible equipment/setup quotes.",
    )

    h1(doc, "10. Financial overview (Year 1)")
    body(
        doc,
        "Detailed month-by-month figures are in the companion document: "
        "SellNearby-BTWEA-12-Month-Cash-Flow.docx. "
        "Important: Back to Work Enterprise Allowance payments are NOT included as business income.",
    )
    table(
        doc,
        ["Year-1 indicator (conservative)", "Projection"],
        [
            ["Card GMV (approx.)", "€45,000 – €70,000"],
            ["Platform revenue (fees + SKUs)", "€4,000 – €7,500"],
            ["Operating costs (lean)", "€1,800 – €2,400"],
            ["Ops cash break-even", "Target within months 3–8 (fee ≥ ~€50–€100/mo burn)"],
            ["Employees Year 1", "0 (founder-operated)"],
        ],
    )

    h1(doc, "11. Risks and mitigation")
    table(
        doc,
        ["Risk", "Mitigation"],
        [
            ["Sellers close deals off-platform", "First-sale fee waiver; concierge onboarding; trust pitch for cautious buyers"],
            ["Slow seller adoption", "Narrow Dublin furniture wedge; weekly lead targets; personal outreach"],
            ["Payment / dispute issues", "Stripe Connect KYC; refund playbook; 48-hour card review window"],
            ["Competition from free classifieds", "Do not compete on national traffic; compete on safer checkout"],
            ["Tech / hosting outage", "VPS backups, monitoring, staged deploys"],
        ],
    )

    h1(doc, "12. 12-month milestones")
    table(
        doc,
        ["Month", "Milestone"],
        [
            ["1–2", "BTWEA approval; Revenue self-employed registration; Stripe live; first paying Dublin sellers"],
            ["3", "Ops cash BEP path; 3-month Intreo review ready (accounts evidence)"],
            ["4–6", "Steady furniture wedge; recurring card GMV; refine conversion"],
            ["7–9", "Expand adjacent Dublin categories if furniture works; 9-month review"],
            ["10–12", "Sustainable monthly fee cover; plan Year-2 growth without depending on BTWEA"],
        ],
    )

    h1(doc, "13. Declaration")
    body(
        doc,
        "I confirm that the information in this business plan is true to the best of my knowledge and that the enterprise "
        "is a new business. I understand I must not commence self-employment for BTWEA purposes until written approval "
        "is received from the Department of Social Protection.",
    )
    body(doc, "")
    body(doc, f"Name: {APPLICANT}")
    body(doc, "Signature: _______________________________")
    body(doc, "Date: ___________________________________")

    return save_doc(doc, OUT / "SellNearby-BTWEA-Business-Plan.docx")


# ---------------------------------------------------------------------------
# 2. Cash flow
# ---------------------------------------------------------------------------

def build_cash_flow() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, f"{BUSINESS} — 12-Month Cash Flow")
    add_subtitle(doc, "BTWEA companion financial projections (EUR)")
    add_subtitle(doc, f"Applicant: {APPLICANT}  |  Proposed start: {START}  |  Structure: {STRUCTURE}")
    body(doc, "")

    h1(doc, "Important notes")
    bullets(
        doc,
        [
            "Applicant is currently on Jobseeker's Allowance (~2 years) and is NOT yet self-employed or trading.",
            "Cash flow starts from the proposed commencement date after written DSP approval.",
            "BTWEA / social welfare payments are EXCLUDED from all income lines below (DSP requirement).",
            "Figures are conservative bootstrap estimates for a founder-operated Irish marketplace pilot.",
            "Platform revenue ≈ marketplace fees on card GMV + optional visibility SKUs.",
            "Assumed blended net take after verification mix ≈ ~8–9% of card GMV before Stripe processing; SKUs add a small amount.",
            "Living costs are personal — not shown as business drawings in the base case (add if your LDC workbook asks).",
            "VAT: treat as outside scope until turnover approaches registration thresholds; confirm with accountant / Revenue.",
        ],
    )

    h1(doc, "Key assumptions")
    table(
        doc,
        ["Assumption", "Value"],
        [
            ["Default seller fee", "10% (8% verified)"],
            ["Lean monthly OpEx (hosting, email, storage, domain share, tools, light marketing)", "€80 early → ~€160 later"],
            ["Card GMV ramp", "€800 (M1) → €9,000 (M12)"],
            ["SKU / upgrades income", "Small % of fees early; grows slowly"],
            ["Employees / wages", "€0"],
            ["Loans", "€0"],
            ["Opening cash (business float)", "€500 own resources"],
        ],
    )

    # Monthly model
    months = [
        ("Jan 2027", 800, 40, 70, 85, 120),
        ("Feb 2027", 1500, 80, 100, 90, 100),
        ("Mar 2027", 2500, 150, 160, 95, 100),
        ("Apr 2027", 3500, 220, 250, 100, 120),
        ("May 2027", 4200, 280, 320, 110, 130),
        ("Jun 2027", 5000, 350, 400, 120, 140),
        ("Jul 2027", 5500, 400, 450, 125, 140),
        ("Aug 2027", 6000, 450, 500, 130, 150),
        ("Sep 2027", 7000, 520, 580, 140, 160),
        ("Oct 2027", 7800, 600, 650, 145, 160),
        ("Nov 2027", 8500, 680, 720, 150, 170),
        ("Dec 2027", 9000, 750, 780, 160, 180),
    ]
    # tuple: name, gmv, sku, fee_income approx, opex, marketing
    # I'll recompute fee as ~8.5% of gmv for clarity in table

    rows = []
    opening = 500.0
    y_fee = y_sku = y_opex = y_mkt = y_net = 0.0
    y_gmv = 0.0
    detail_rows = []

    for name, gmv, sku, _fee_hint, opex, mkt in months:
        fee = round(gmv * 0.085, 0)
        income = fee + sku
        costs = opex + mkt
        net = income - costs
        closing = opening + net
        y_gmv += gmv
        y_fee += fee
        y_sku += sku
        y_opex += opex
        y_mkt += mkt
        y_net += net
        detail_rows.append(
            [
                name,
                f"{gmv:,.0f}",
                f"{fee:,.0f}",
                f"{sku:,.0f}",
                f"{income:,.0f}",
                f"{opex:,.0f}",
                f"{mkt:,.0f}",
                f"{costs:,.0f}",
                f"{net:,.0f}",
                f"{closing:,.0f}",
            ]
        )
        opening = closing

    h1(doc, "Month-by-month cash flow (business only)")
    table(
        doc,
        [
            "Month",
            "Card GMV",
            "Fee income",
            "SKU income",
            "Total income",
            "OpEx",
            "Marketing",
            "Total costs",
            "Net",
            "Closing cash",
        ],
        detail_rows,
    )
    body(
        doc,
        "Fee income is modelled at about 8.5% of card GMV (blend of 10%/8% after verification mix). "
        "Stripe processing is largely borne on the Connect charge path; residual platform costs sit in OpEx.",
    )

    h1(doc, "Year-1 totals")
    table(
        doc,
        ["Line", "EUR"],
        [
            ["Card GMV (not revenue)", f"{y_gmv:,.0f}"],
            ["Marketplace fee income", f"{y_fee:,.0f}"],
            ["SKU / upgrades income", f"{y_sku:,.0f}"],
            ["Total business income", f"{y_fee + y_sku:,.0f}"],
            ["Operating costs (OpEx)", f"{y_opex:,.0f}"],
            ["Marketing", f"{y_mkt:,.0f}"],
            ["Total costs", f"{y_opex + y_mkt:,.0f}"],
            ["Net business cash generated", f"{y_net:,.0f}"],
            ["Opening float", "500"],
            ["Indicative closing cash (ex-BTWEA)", f"{500 + y_net:,.0f}"],
        ],
    )

    h1(doc, "Sensitivity (optional discussion with Enterprise Officer)")
    table(
        doc,
        ["Scenario", "Year-1 platform income", "Comment"],
        [
            ["Low", "≈ €3,000 – €4,000", "Slower seller adoption; still covers lean OpEx"],
            ["Base (this sheet)", f"≈ €{y_fee + y_sku:,.0f}", "Dublin furniture wedge executes"],
            ["Stretch", "≈ €10,000 – €15,000", "Faster card GMV; still bootstrap-scale"],
        ],
    )

    h1(doc, "Alignment with BTW2")
    bullets(
        doc,
        [
            "Start-up costs on form: €5,000 (see ESG / start-up costs sheet).",
            "Own resources: time, development, hosting €50–€100/month; no loans.",
            "Proposed start: 05/01/2027 — subject to written DSP approval.",
        ],
    )

    body(doc, "")
    body(doc, f"Prepared for: {APPLICANT}")
    body(doc, "Signature: _______________________________    Date: ______________")

    return save_doc(doc, OUT / "SellNearby-BTWEA-12-Month-Cash-Flow.docx")


# ---------------------------------------------------------------------------
# 3. CV / experience
# ---------------------------------------------------------------------------

def build_cv() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, "Relevant Experience Summary")
    add_subtitle(doc, f"BTWEA supporting document — {APPLICANT}")
    body(doc, "")

    h1(doc, "Current status")
    body(doc, CURRENT_STATUS)

    h1(doc, "Profile")
    body(
        doc,
        "Senior Software Engineer and Full-Stack Developer with 10+ years’ experience building web platforms, "
        "eCommerce systems, and marketplace-style applications in PAYE roles. "
        "No previous self-employment history. Founder-developer preparing to launch SellNearby, "
        "a local community marketplace for Ireland, under BTWEA after approval.",
    )

    h1(doc, "Relevance to SellNearby")
    bullets(
        doc,
        [
            "Can build, host, secure, and operate the product without hiring developers at start-up.",
            "Understands payments (Stripe Connect), verification/KYC flows, and trust/safety features.",
            "Employed delivery experience (scoping, shipping, mentoring) transfers to running a sole-trader marketplace.",
            "Dublin-based; can execute local seller onboarding in person / by phone.",
        ],
    )

    h1(doc, "Skills")
    bullets(
        doc,
        [
            "Full-stack web development (TypeScript, APIs, databases, cloud/VPS deploy).",
            "Marketplace / eCommerce patterns: listings, search, chat, payments, admin tools.",
            "Product operations: release checklists, monitoring, customer support workflows.",
            "Communication: seller outreach scripts and concierge onboarding for Dublin pilot.",
        ],
    )

    h1(doc, "Employment timeline (BTWEA-relevant)")
    bullets(
        doc,
        [
            f"Last employment: Amharctech Ltd, Senior Software Developer (Feb 2022 – {LAST_EMPLOYMENT_ENDED}).",
            f"Jobseeker's Allowance: continuous since {JA_FROM}.",
            "No previous self-employment or freelance self-employment.",
            "Full CV: SellNearby-BTWEA-CV.docx (also saved under d:\\myCV\\Sujan Hossain.docx).",
        ],
    )

    h1(doc, "Proposed venture (after approval)")
    body(
        doc,
        "SellNearby (sellnearby.ie): community marketplace with free listing/messaging core, optional card checkout, "
        "seller verification, storefronts, and monetisation (platform fee + visibility SKUs). Pilot focus: Dublin furniture sellers. "
        "Commercial trading and Revenue self-employment registration will begin only after written BTWEA approval.",
    )

    return save_doc(doc, OUT / "SellNearby-BTWEA-Experience-Summary.docx")


# ---------------------------------------------------------------------------
# 4. ESG / start-up costs
# ---------------------------------------------------------------------------

def build_startup_costs() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, "Start-up Costs & Enterprise Support Grant List")
    add_subtitle(doc, f"{BUSINESS} — BTWEA supporting document")
    add_subtitle(doc, f"Applicant: {APPLICANT}")
    body(doc, "")

    h1(doc, "Purpose")
    body(
        doc,
        "This sheet supports BTW2 questions on start-up costs and own resources, and prepares a draft shopping list "
        "for the Enterprise Support Grant (ESG, up to €2,500) after BTWEA approval. Obtain real quotes before ESG claim.",
    )

    h1(doc, "Start-up cost summary (aligned to ≈ €5,000 on BTW2)")
    table(
        doc,
        ["Category", "Estimated EUR", "Own / ESG", "Notes"],
        [
            ["Hosting & infrastructure buffer", "300", "Own / ESG", "OVH VPS, backups"],
            ["Domain, DNS, email auth, tooling", "200", "Own", "Ongoing domain + setup"],
            ["Object storage / CDN images", "150", "Own / ESG", "Cloudflare R2 or equivalent"],
            ["Transactional email / SMS buffer", "200", "Own / ESG", "Brevo / SMS credits"],
            ["Payment setup & smoke tests", "100", "Own", "Stripe live test purchases"],
            ["Accountant / bookkeeping setup", "500", "ESG", "Sole trader setup, chart of accounts"],
            ["Local marketing & flyers", "800", "ESG", "Print + small local ads"],
            ["Phone / mobile data for outreach", "200", "ESG", "Seller onboarding calls"],
            ["Office peripherals / admin", "300", "ESG", "Printer ink, stationery, cables"],
            ["Legal / terms review buffer", "400", "ESG / Own", "If solicitor review needed"],
            ["Software subscriptions (Year 1 share)", "250", "Own", "e.g. Cursor / productivity"],
            ["Contingency", "1,600", "Own", "Unexpected setup costs"],
            ["TOTAL", "5,000", "", "Matches BTW2 start-up costs"],
        ],
    )

    h1(doc, "Own resources already invested")
    bullets(
        doc,
        [
            "Founder development time to build SellNearby (major non-cash investment).",
            "Historical tooling/hosting during build (approx. €9,600 cumulative cash over build period — reference only).",
            "Current monthly hosting ~€50–€100.",
            "No loans received or applied for.",
        ],
    )

    h1(doc, "Draft ESG priority items (after approval — get quotes)")
    table(
        doc,
        ["Priority", "Item", "Est. EUR", "Why needed"],
        [
            ["1", "Accountant / Revenue setup support", "300–500", "Correct self-employed registration & books"],
            ["2", "Local print marketing / flyers", "400–800", "Dublin furniture seller acquisition"],
            ["3", "Hosting prepaid / backup upgrade", "200–300", "Reliable trading platform"],
            ["4", "Phone credit / headset / outreach tools", "100–200", "Concierge onboarding"],
            ["5", "Basic peripherals / admin kit", "150–300", "Day-to-day operations"],
        ],
    )
    body(
        doc,
        "ESG is claimed with Intreo using supplier quotes after BTWEA is awarded. Do not spend expecting automatic refund "
        "without approval. Confirm eligible categories with your Employment Personal Adviser.",
    )

    h1(doc, "Next admin steps")
    bullets(
        doc,
        [
            "Submit BTW2 to Intreo Employment Personal Adviser.",
            "Complete suitability assessment → LDC referral.",
            "Finish SYOB course; refine this pack with Enterprise Officer.",
            "Register as self-employed with Revenue when instructed (TR1 / ROS).",
            "After written approval: start trading; submit ESG quotes if applying.",
        ],
    )

    body(doc, "")
    body(doc, f"Name: {APPLICANT}")
    body(doc, "Signature: _______________________________    Date: ______________")

    return save_doc(doc, OUT / "SellNearby-BTWEA-Startup-Costs-and-ESG.docx")


# ---------------------------------------------------------------------------
# 5. Checklist / next steps
# ---------------------------------------------------------------------------

def build_checklist() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, "BTWEA Application Checklist & Next Steps")
    add_subtitle(doc, f"{BUSINESS} — {APPLICANT}")
    body(doc, "")

    h1(doc, "Your situation (confirmed)")
    bullets(
        doc,
        [
            f"Last job ended {LAST_EMPLOYMENT_ENDED}; Jobseeker's Allowance from {JA_FROM} → well over the 9-month continuous rule (Intreo will verify your claim).",
            "No previous self-employment / freelance history → answer No to prior self-employment questions.",
            "Not currently self-employed → correct for BTWEA; apply before starting the new business.",
            "On BTW2 Q22 (Revenue self-employed registration): answer No until after approval.",
            "Building the product / preparing docs is fine; taking paying customers / declaring self-employment trading is not, until written approval.",
        ],
    )

    h1(doc, "Do this now")
    bullets(
        doc,
        [
            "Sign and date BTW2 Part 6.",
            "Submit BTW2 to your local Intreo Employment Personal Adviser.",
            "Book / attend Assessment of Suitability.",
            "Ask which Local Development Company (LDC) you will be referred to (Dublin 14 often South Dublin County Partnership — confirm with Intreo).",
            "Do NOT start trading until you receive written DSP approval.",
        ],
    )

    h1(doc, "Documents in this pack")
    table(
        doc,
        ["File", "Use"],
        [
            ["SellNearby-BTWEA-Business-Plan.docx", "Core business plan for LDC / Intreo"],
            ["SellNearby-BTWEA-12-Month-Cash-Flow.docx", "1-year projections (excludes BTWEA income)"],
            ["SellNearby-BTWEA-CV.docx", "Full CV (no freelance/self-employment history); master also at d:\\myCV\\Sujan Hossain.docx"],
            ["SellNearby-BTWEA-Experience-Summary.docx", "Short skills / timeline summary"],
            ["SellNearby-BTWEA-Startup-Costs-and-ESG.docx", "Start-up costs + ESG quote planning"],
            ["SellNearby-BTWEA-Interview-QA.docx", "Likely Intreo/LDC questions with prepared answers"],
            ["SellNearby-BTWEA-Checklist-and-Next-Steps.docx", "This checklist"],
        ],
    )

    h1(doc, "Still to obtain / complete with LDC")
    bullets(
        doc,
        [
            "Start Your Own Business (SYOB) course confirmation.",
            "LDC Business Plan Workbook (map this plan into their template if they require it).",
            "LDC Enterprise Officer stamp / recommendation on BTW2.",
            "Revenue registration evidence (TR1 / ROS) when required.",
            "Any licences/permits if later activities need them (software marketplace typically none beyond standard trading).",
            "Tax clearance / TCAN only if specifically requested (usually more relevant if previously self-employed — not your case).",
        ],
    )

    h1(doc, "LEO note")
    body(
        doc,
        "Local Enterprise Office (LEO) is optional mentoring/grants support. It is NOT the BTWEA approval path. "
        "BTWEA requires Intreo + Local Development Company (Partnership). You may contact LEO later for extra mentoring; "
        "LEO grants do not stop BTWEA entitlement.",
    )

    h1(doc, "Official links")
    bullets(
        doc,
        [
            "BTWEA: https://www.gov.ie/en/department-of-social-protection/services/back-to-work-enterprise-allowance/",
            "Intreo centres: https://www.gov.ie/intreocentres",
            "South Dublin County Partnership (if applicable): https://sdcpartnership.ie/",
        ],
    )

    return save_doc(doc, OUT / "SellNearby-BTWEA-Checklist-and-Next-Steps.docx")


def _qa(doc: Document, question: str, answer: str) -> None:
    p = doc.add_paragraph()
    r = p.add_run(f"Q: {question}")
    r.bold = True
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(2)
    a = doc.add_paragraph()
    ar = a.add_run("A: ")
    ar.bold = True
    a.add_run(answer)
    a.paragraph_format.space_after = Pt(4)


def build_interview_qa() -> Path:
    doc = Document()
    style_doc(doc)
    add_title(doc, "BTWEA Interview / Assessment Q&A")
    add_subtitle(doc, f"{BUSINESS} — prepared answers for Intreo & Local Development Company")
    add_subtitle(doc, f"Applicant: {APPLICANT}")
    body(doc, "")
    body(
        doc,
        "Use these as talking points. Speak naturally; do not read word-for-word. "
        "Keep answers short, honest, and consistent with your BTW2, business plan, cash flow, and CV.",
    )

    h1(doc, "1. Eligibility and personal situation")
    _qa(
        doc,
        "What payment are you on, and for how long?",
        f"I’m on Jobseeker’s Allowance. My last job ended in {LAST_EMPLOYMENT_ENDED}, and I’ve been on Jobseeker’s "
        f"continuously since {JA_FROM}. That’s well over the nine-month requirement.",
    )
    _qa(
        doc,
        "Have you had Back to Work Enterprise Allowance or Short-Term Enterprise Allowance before?",
        "No. This is my first application.",
    )
    _qa(
        doc,
        "Are you currently self-employed or registered with Revenue as self-employed?",
        "No. I’m not trading and I’m not registered as self-employed for SellNearby. I’ll register with Revenue "
        "and start only after I get written BTWEA approval.",
    )
    _qa(
        doc,
        "Have you ever been self-employed or freelancing?",
        "No. I have no self-employment history and I was never a freelancer. My software career has been PAYE employment. "
        "SellNearby will be my first self-employed venture after written BTWEA approval.",
    )
    _qa(
        doc,
        "Why self-employment instead of another job?",
        "I’ve spent years building software products. SellNearby is a real local marketplace I’ve already built, "
        "with a clear Dublin launch plan. BTWEA lets me start properly with mentoring and a tapering payment while "
        "the business finds customers. I’m committed to running it full-time once approved.",
    )
    _qa(
        doc,
        "When do you want to start?",
        f"Proposed start is {START}, subject to written approval. If approval is later, I’ll agree a revised start "
        "date with my Employment Personal Adviser — I won’t trade before approval.",
    )

    h1(doc, "2. The business idea")
    _qa(
        doc,
        "What is the business?",
        "SellNearby is a local community marketplace website for Ireland. People list items for free, message buyers, "
        "and can optionally pay by card through Stripe. I earn mainly from a seller fee on completed card sales, "
        "plus optional boosts and featured listings. I’m not selling the goods myself — I provide the platform.",
    )
    _qa(
        doc,
        "Is this a new business?",
        "Yes. New brand, new product, new trading activity. I’ve prepared the software while on Jobseeker’s, "
        "but I have not opened commercial trading pending approval.",
    )
    _qa(
        doc,
        "Who are your customers?",
        "Year one focuses on Dublin: private sellers and small furniture / second-hand sellers who already use "
        "DoneDeal or Facebook, plus buyers who want a safer card option and receipt for higher-value local items.",
    )
    _qa(
        doc,
        "How will you make money?",
        "Primary: about 8–10% platform fee when a seller completes a card checkout. Secondary: small paid upgrades "
        "like boosts and featured listings. Cash meetups arranged in chat stay free — that’s fine for trust, but "
        "my growth plan pushes card checkout for careful buyers.",
    )
    _qa(
        doc,
        "What makes you different from DoneDeal or Facebook Marketplace?",
        "Those are mainly free classifieds. SellNearby adds verified sellers, Stripe card checkout, receipts, "
        "store pages, and seller tools. Sellers can keep using DoneDeal/Facebook and add SellNearby as the safer "
        "card-pay option — I’m not asking them to abandon existing sites overnight.",
    )
    _qa(
        doc,
        "Will you put other local businesses out of business? (displacement)",
        "No. I’m not opening a furniture shop or undercutting traders with a subsidised storefront. "
        "I’m providing software infrastructure. Year-one strategy is multi-homing and a narrow Dublin furniture "
        "wedge, not national displacement of DoneDeal.",
    )
    _qa(
        doc,
        "Is the work seasonal or part-time?",
        "No. It’s a year-round online marketplace. Once approved I’ll operate it as my full-time work — "
        "onboarding sellers, support, product, and local outreach during Irish business hours, platform available online daily.",
    )

    h1(doc, "3. Skills, preparation, and viability")
    _qa(
        doc,
        "What experience do you have to run this?",
        "Over ten years as a senior/full-stack software engineer, including eCommerce and marketplace-style systems. "
        "I’ve already built SellNearby: listings, chat, payments, verification, admin tools. Past project delivery "
        "also taught me scoping and client communication. I’ll complete the Start Your Own Business course with the LDC.",
    )
    _qa(
        doc,
        "Have you done market research?",
        "Yes. Irish users know DoneDeal/Facebook, but higher-value local buyers often want card safety. "
        "My pilot plan targets Dublin furniture sellers who already post online — 3 to 5 serious sellers per week "
        "via concierge onboarding, not a broad national ad campaign.",
    )
    _qa(
        doc,
        "How will you get your first customers?",
        "Manual Dublin outreach: Maps, walk-ins, DoneDeal/Facebook/Instagram sellers, referrals. "
        "I’ll help with verification, Stripe Connect, photos, and the first listing. First successful card sale "
        "can be fee-free to encourage adoption.",
    )
    _qa(
        doc,
        "What are your start-up costs and how are you funding them?",
        "About €5,000 all-in for setup buffer. I’ve already invested my time building the product and pay lean "
        "hosting (~€50–€100/month). No loans. After approval I may apply for the Enterprise Support Grant "
        "(up to €2,500) with proper quotes for eligible items.",
    )
    _qa(
        doc,
        "Show us the numbers — is it viable without counting BTWEA?",
        "Yes. My 12-month cash flow excludes BTWEA entirely. It’s a conservative bootstrap: lean costs, "
        "ramping Dublin card sales, targeting ops break-even when monthly fees cover roughly €50–€100 hosting/tools. "
        "I’m not projecting Distilled/DoneDeal scale in year one.",
    )
    _qa(
        doc,
        "What if it doesn’t work?",
        "I’ll review early with my Employment Personal Adviser and LDC mentor — BTWEA has check-ins. "
        "If the model isn’t viable, I’ll be honest and look at employment or a revised plan. "
        "I’m not treating the allowance as permanent income; the goal is a self-sustaining business.",
    )

    h1(doc, "4. Operations, compliance, and rules")
    _qa(
        doc,
        "Have you already started trading?",
        "No. Preparing the product and documents is not the same as trading. I will not take paying customers "
        "or commence self-employment for BTWEA until I have written approval.",
    )
    _qa(
        doc,
        "Where will you work from?",
        "Home-based in Dublin 14, trading online across Ireland with a Dublin-first pilot. "
        "Seller onboarding can be by phone, video, or local meetups as needed.",
    )
    _qa(
        doc,
        "Will you employ anyone?",
        "Not at the start. Founder-operated sole trader. If I hire later I can look at supports like JobsPlus then.",
    )
    _qa(
        doc,
        "What about tax, GDPR, and payments compliance?",
        "I’ll register as a sole trader with Revenue when instructed. Card data stays with Stripe; "
        "sellers complete Stripe Connect KYC for payouts. I’ll follow privacy/GDPR for user data and keep "
        "basic books from day one — accountant setup is in my start-up cost plan.",
    )
    _qa(
        doc,
        "Do you need licences?",
        "For a software marketplace, no special trade licence beyond normal self-employment and payment-provider rules. "
        "If something specific arises, I’ll check with the LDC/Enterprise Officer before trading.",
    )
    _qa(
        doc,
        "Can you work outside Ireland / travel for the business?",
        "The business is Ireland-based. If a short business trip were ever needed, I’d agree it in advance "
        "with my Employment Personal Adviser as required under the scheme.",
    )

    h1(doc, "5. Tricky / challenge questions")
    _qa(
        doc,
        "Isn’t the market already saturated?",
        "National classifieds are crowded for attention. I’m not competing for ‘every sofa in Ireland’ SEO. "
        "I’m competing for a smaller job: safer local card checkout with verification. That’s underserved in Ireland "
        "compared with pure free listings.",
    )
    _qa(
        doc,
        "Sellers will just close the deal on WhatsApp and avoid your fee — how do you survive?",
        "That’s the main risk. Mitigation: first-sale fee waiver, concierge setup, and pitching card+receipt "
        "to cautious buyers. Cash remains allowed, but my outreach targets sellers who want to close nervous buyers.",
    )
    _qa(
        doc,
        "You built the site already — isn’t that trading?",
        "Building and testing a product is preparation. Trading means offering the service commercially to customers. "
        "I haven’t commenced BTWEA self-employment and I’ll wait for written approval before launch trading.",
    )
    _qa(
        doc,
        "Why should we believe the cash-flow figures?",
        "They’re conservative and exclude the allowance. Costs are real (hosting, tools, light marketing). "
        "Revenue ramps with a specific Dublin furniture acquisition plan. I’m happy to refine the workbook "
        "with the Enterprise Officer — I want a plan that survives scrutiny, not inflated numbers.",
    )
    _qa(
        doc,
        "What will you do in the first 30–90 days after approval?",
        "Register with Revenue as required, switch Stripe to live trading, onboard the first Dublin furniture sellers, "
        "publish listings, complete first card sales, keep simple books, and attend LDC mentoring / Intreo reviews.",
    )
    _qa(
        doc,
        "How many hours per week will you work?",
        "Full-time — roughly a standard working week and whatever the launch needs. This isn’t a sideline.",
    )

    h1(doc, "6. Quick phrases to keep consistent")
    bullets(
        doc,
        [
            "New enterprise — first time self-employed; no freelance history.",
            f"JA since {JA_FROM}; last job ended {LAST_EMPLOYMENT_ENDED}.",
            "No trading until written approval.",
            "Revenue from card fees + optional boosts; cash chat deals allowed but not the growth plan.",
            "Dublin furniture wedge first; multi-home with DoneDeal/Facebook.",
            "BTWEA payment is not counted in business cash flow.",
            "Sole trader, no staff at start, home-based Dublin 14.",
        ],
    )

    h1(doc, "7. Questions you can ask them")
    bullets(
        doc,
        [
            "Which Local Development Company will I be referred to?",
            "When is the next Start Your Own Business course?",
            "What exact documents do you need in the final stamped pack?",
            "When should I complete Revenue registration (TR1/ROS) relative to approval?",
            "How does the Enterprise Support Grant quote process work after approval?",
            "What will you look for at the 3-month and 9-month reviews?",
        ],
    )

    body(doc, "")
    body(doc, f"Name: {APPLICANT}")
    body(doc, "Signature: _______________________________    Date: ______________")

    return save_doc(doc, OUT / "SellNearby-BTWEA-Interview-QA.docx")


def _cv_heading(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text.upper())
    run.bold = True
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(0x1A, 0x3A, 0x2A)
    p.space_before = Pt(12)
    p.space_after = Pt(4)


def _cv_job(doc: Document, dates: str, title: str, bullets_list: list[str]) -> None:
    p = doc.add_paragraph()
    r = p.add_run(dates)
    r.bold = True
    p.add_run(f"  |  {title}")
    p.paragraph_format.space_after = Pt(2)
    for b in bullets_list:
        bp = doc.add_paragraph(b, style="List Bullet")
        bp.paragraph_format.space_after = Pt(1)


def build_full_cv() -> list[Path]:
    """BTWEA-safe CV: write pack copy + overwrite d:\\myCV\\Sujan Hossain.docx."""
    doc = Document()
    style_doc(doc)
    for section in doc.sections:
        section.top_margin = Cm(1.6)
        section.bottom_margin = Cm(1.6)

    name = doc.add_paragraph()
    name.alignment = WD_ALIGN_PARAGRAPH.CENTER
    nr = name.add_run("MD SUJAN HOSSAIN")
    nr.bold = True
    nr.font.size = Pt(18)

    contact = doc.add_paragraph()
    contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
    contact.add_run(
        "Dublin 14  |  087 6911 099  |  sujanhossain313@gmail.com\n"
        "LinkedIn: https://ie.linkedin.com/in/sujanhossain313  |  SellNearby: https://sellnearby.ie"
    )

    _cv_heading(doc, "Profile")
    body(
        doc,
        "Full-stack / senior software engineer with 10+ years’ PAYE experience delivering web platforms, APIs, and "
        "data-driven systems (React, Node.js, PHP/Laravel, SQL/NoSQL, cloud). Currently preparing to launch "
        "SellNearby, a Dublin community marketplace, under the Back to Work Enterprise Allowance after written "
        "approval. No previous self-employment or freelance history. Not currently self-employed or trading.",
    )

    _cv_heading(doc, "Current status (for BTWEA / Intreo)")
    bullets(
        doc,
        [
            f"Last PAYE employment ended {LAST_EMPLOYMENT_ENDED} (Amharctech Ltd).",
            f"Jobseeker’s Allowance continuously since {JA_FROM}.",
            "No previous self-employment / freelance self-employment.",
            "Not registered as self-employed for SellNearby; will register only after written BTWEA approval.",
        ],
    )

    _cv_heading(doc, "Core skills")
    bullets(
        doc,
        [
            "Languages / stacks: JavaScript/TypeScript (React, Node.js, Express), PHP (Laravel, CakePHP), Java, C#; SQL & NoSQL (MySQL, PostgreSQL, MongoDB).",
            "APIs & architecture: REST APIs, modular/service-oriented design, event-driven patterns; CI/CD and automated testing (Jest, Mocha, Cypress, GitHub Actions).",
            "Cloud & tools: AWS/Azure familiarity, Git/GitHub/Bitbucket, Jira/Trello, VS Code/IntelliJ.",
            "Marketplace / payments (SellNearby): listings, real-time chat, Stripe Connect, verification, monetisation SKUs, VPS deploy.",
            "Soft skills: mentoring juniors, cross-functional communication, structured problem-solving.",
        ],
    )

    _cv_heading(doc, "Work experience")
    _cv_job(
        doc,
        f"{JA_FROM} – Present",
        "Career break — Jobseeker’s Allowance (Ireland)",
        [
            "Actively preparing a new enterprise (SellNearby) and BTWEA application pack with Intreo / Local Development Company support.",
            "Built and refined the SellNearby platform in preparation for launch after written approval (not commercial trading).",
        ],
    )
    _cv_job(
        doc,
        "02/2022 – 05/2023",
        "Amharctech Ltd — Senior Software Developer",
        [
            "Architected scalable systems with improved database mapping/indexing (material query-time and efficiency gains).",
            "Built and integrated a native Android app with REST APIs to streamline order-processing workflows.",
            "Mentored junior developers and improved team delivery practices.",
        ],
    )
    _cv_job(
        doc,
        "09/2016 – 03/2020",
        "Prime Cargo Ltd — Full Stack Developer",
        [
            "Supported product/IT initiatives with data analysis and system improvements tied to market and sales insight.",
            "Mentored junior analysts/developers and improved delivery efficiency.",
            "Improved IT support and CRM-related processes, raising customer satisfaction outcomes.",
        ],
    )
    _cv_job(
        doc,
        "01/2013 – 09/2016",
        "EU Money Transfer Ltd — Web Developer",
        [
            "Engineered and maintained a global money-transfer web application with multi-bank API integrations.",
            "Hardened reliability through upgrades, backups, and performance work.",
            "Led a small development team of two with a focus on UI quality and defect reduction.",
        ],
    )
    _cv_job(
        doc,
        "05/2009 – 10/2015",
        "Debenhams — Sales Assistant",
        [
            "Customer service, stock, and merchandising in a busy retail environment; recognised for excellent customer service.",
        ],
    )
    _cv_job(
        doc,
        "2007 – 2009",
        "SSP / Burger King — Sales Assistant",
        [
            "Front-line customer service, teamwork, and operational discipline in high-volume hospitality retail.",
        ],
    )

    _cv_heading(doc, "Education")
    bullets(
        doc,
        [
            "Postgraduate Diploma in Cybersecurity — National College of Ireland (2021–2022).",
            "Higher Diploma in Science in Software Development — National College of Ireland (2020–2021).",
            "B.Sc. in Computer Science and Engineering — Northern University, Bangladesh (2002–2006).",
        ],
    )

    _cv_heading(doc, "Interests")
    body(
        doc,
        "Team sports (football, cricket — including Clondalkin Cricket Club), chess/problem-solving, and exploring Ireland. "
        "References available on request.",
    )

    pack_path = save_doc(doc, OUT / "SellNearby-BTWEA-CV.docx")
    mycv = Path(r"d:\myCV\Sujan Hossain.docx")
    mycv.parent.mkdir(parents=True, exist_ok=True)
    mycv_path = save_doc(doc, mycv)
    return [pack_path, mycv_path]


def main() -> None:
    # Remove duplicate -updated copies before regenerating a single clean set.
    for p in OUT.glob("*-updated.docx"):
        try:
            p.unlink()
            print("deleted", p.name)
        except OSError as e:
            print("could not delete", p.name, e)

    paths: list[Path] = []
    paths.extend(
        [
            build_business_plan(),
            build_cash_flow(),
            build_cv(),
            build_startup_costs(),
            build_checklist(),
            build_interview_qa(),
        ]
    )
    paths.extend(build_full_cv())
    for p in paths:
        print(p)


if __name__ == "__main__":
    main()
