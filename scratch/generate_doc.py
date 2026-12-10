import os
import sys
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def create_client_guide():
    doc = docx.Document()

    # Set page margins (1 inch all around)
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        section.different_first_page_header_footer = True
        
        # Header & Footer setup
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("Transport Management System — Client User Guide")
        hrun.font.name = "Calibri"
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = RGBColor(100, 116, 139) # Slate

        footer = section.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        frun_left = fp.add_run("Confidential — For Client & Internal Business Use Only")
        frun_left.font.name = "Calibri"
        frun_left.font.size = Pt(8.5)
        frun_left.font.color.rgb = RGBColor(100, 116, 139)

    # Color Palette Definitions
    COLOR_PRIMARY = RGBColor(27, 42, 91)     # Deep Royal Navy #1B2A5B
    COLOR_SECONDARY = RGBColor(247, 148, 29) # Warm Brand Amber #F7941D
    COLOR_TEXT_MAIN = RGBColor(15, 23, 42)   # Dark Slate #0F172A
    COLOR_TEXT_MUTED = RGBColor(71, 85, 105) # Muted Slate #475569
    COLOR_SUCCESS = RGBColor(5, 150, 105)    # Emerald Green #059669
    COLOR_ACCENT = RGBColor(37, 99, 235)     # Vibrant Blue #2563EB

    # Helper: Insert element into tcPr in strict OOXML CT_TcPr schema order
    TCPR_ORDER = [
        "w:cnfStyle", "w:tcW", "w:gridSpan", "w:hMerge", "w:vMerge",
        "w:tcBorders", "w:shd", "w:noWrap", "w:tcMar", "w:textDirection",
        "w:tcFitText", "w:vAlign", "w:hideMark", "w:headers", "w:tcPrChange",
    ]

    def set_tcPr_element(cell, element):
        tcPr = cell._tc.get_or_add_tcPr()
        tag = element.tag
        for existing in tcPr.findall(tag):
            tcPr.remove(existing)
        local_name = f"w:{tag.split('}')[-1]}"
        target_idx = TCPR_ORDER.index(local_name) if local_name in TCPR_ORDER else len(TCPR_ORDER)
        for i, child in enumerate(tcPr):
            child_name = f"w:{child.tag.split('}')[-1]}"
            child_idx = TCPR_ORDER.index(child_name) if child_name in TCPR_ORDER else len(TCPR_ORDER)
            if child_idx > target_idx:
                tcPr.insert(i, element)
                return
        tcPr.append(element)

    # Helper: Set Cell Shading
    def set_cell_background(cell, hex_color):
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:val="clear" w:color="auto" w:fill="{hex_color}"/>')
        set_tcPr_element(cell, shading)

    # Helper: Set Cell Margins (Padding)
    def set_cell_margins(cell, top=120, bottom=120, left=150, right=150):
        tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
        set_tcPr_element(cell, tcMar)

    # Helper: Set Cell Borders
    def set_cell_border(cell, **kwargs):
        """
        kwargs: top, bottom, left, right
        values: dict(sz=12, val='single', color='FF0000')
        """
        tcBorders = parse_xml(f'<w:tcBorders {nsdecls("w")}/>')
        for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
            edge_data = kwargs.get(edge)
            if edge_data:
                tag = f'<w:{edge} {nsdecls("w")} w:val="{edge_data.get("val", "single")}" w:sz="{edge_data.get("sz", "4")}" w:space="0" w:color="{edge_data.get("color", "CBD5E1")}"/>'
                tcBorders.append(parse_xml(tag))
            else:
                tag = f'<w:{edge} {nsdecls("w")} w:val="none"/>'
                tcBorders.append(parse_xml(tag))
        set_tcPr_element(cell, tcBorders)

    # Helper: Heading 1
    def add_h1(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(18)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(17)
        run.font.bold = True
        run.font.color.rgb = COLOR_PRIMARY
        return p

    # Helper: Heading 2
    def add_h2(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(13.5)
        run.font.bold = True
        run.font.color.rgb = COLOR_PRIMARY
        return p

    # Helper: Heading 3
    def add_h3(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(11.5)
        run.font.bold = True
        run.font.color.rgb = COLOR_SECONDARY
        return p

    # Helper: Body Paragraph
    def add_body(text, bold_prefix=None, space_after=5):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            run_b = p.add_run(bold_prefix)
            run_b.font.name = "Calibri"
            run_b.font.size = Pt(10.5)
            run_b.font.bold = True
            run_b.font.color.rgb = COLOR_TEXT_MAIN
        run_t = p.add_run(text)
        run_t.font.name = "Calibri"
        run_t.font.size = Pt(10.5)
        run_t.font.color.rgb = COLOR_TEXT_MAIN
        return p

    # Helper: Bullet Item
    def add_bullet(text, bold_prefix=None):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            run_b = p.add_run(bold_prefix)
            run_b.font.name = "Calibri"
            run_b.font.size = Pt(10)
            run_b.font.bold = True
            run_b.font.color.rgb = COLOR_TEXT_MAIN
        run_t = p.add_run(text)
        run_t.font.name = "Calibri"
        run_t.font.size = Pt(10)
        run_t.font.color.rgb = COLOR_TEXT_MAIN
        return p

    # Helper: Callout Box
    def add_callout(title, text, style_type="info"):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False
        cell = tbl.cell(0, 0)
        cell.width = Inches(6.5)

        bg_color = "F8FAFC"
        border_color = "1B2A5B"
        title_color = COLOR_PRIMARY

        if style_type == "warning":
            bg_color = "FFFBEB"
            border_color = "F59E0B"
            title_color = RGBColor(180, 83, 9)
        elif style_type == "success":
            bg_color = "ECFDF5"
            border_color = "10B981"
            title_color = RGBColor(4, 120, 87)
        elif style_type == "note":
            bg_color = "EFF6FF"
            border_color = "3B82F6"
            title_color = RGBColor(29, 78, 216)

        set_cell_background(cell, bg_color)
        set_cell_margins(cell, top=140, bottom=140, left=180, right=180)
        set_cell_border(cell, 
            left=dict(val="single", sz=18, color=border_color),
            top=dict(val="single", sz=4, color="E2E8F0"),
            right=dict(val="single", sz=4, color="E2E8F0"),
            bottom=dict(val="single", sz=4, color="E2E8F0")
        )

        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(2)
        r_title = p.add_run(f"★ {title}\n")
        r_title.font.name = "Calibri"
        r_title.font.size = Pt(10.5)
        r_title.font.bold = True
        r_title.font.color.rgb = title_color

        r_body = p.add_run(text)
        r_body.font.name = "Calibri"
        r_body.font.size = Pt(9.5)
        r_body.font.color.rgb = COLOR_TEXT_MAIN

        # Add spacing after table
        sp_p = doc.add_paragraph()
        sp_p.paragraph_format.space_before = Pt(0)
        sp_p.paragraph_format.space_after = Pt(6)

    # Helper: Create Formatted Table
    def create_table(headers, rows_data, col_widths=None):
        tbl = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False

        # Header Row
        hdr_cells = tbl.rows[0].cells
        for i, header_text in enumerate(headers):
            hdr_cells[i].text = header_text
            set_cell_background(hdr_cells[i], "1B2A5B")
            set_cell_margins(hdr_cells[i], top=140, bottom=140, left=140, right=140)
            set_cell_border(hdr_cells[i], 
                top=dict(val="single", sz=6, color="1B2A5B"),
                bottom=dict(val="single", sz=12, color="F7941D"),
                left=dict(val="single", sz=4, color="334155"),
                right=dict(val="single", sz=4, color="334155")
            )
            p = hdr_cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.name = "Calibri"
                run.font.size = Pt(9.5)
                run.font.bold = True
                run.font.color.rgb = RGBColor(255, 255, 255)
            if col_widths and i < len(col_widths):
                hdr_cells[i].width = Inches(col_widths[i])

        # Data Rows
        for r_idx, row_values in enumerate(rows_data):
            row_cells = tbl.rows[r_idx + 1].cells
            bg_color = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
            for c_idx, val in enumerate(row_values):
                row_cells[c_idx].text = str(val)
                set_cell_background(row_cells[c_idx], bg_color)
                set_cell_margins(row_cells[c_idx], top=100, bottom=100, left=120, right=120)
                set_cell_border(row_cells[c_idx], 
                    top=dict(val="single", sz=4, color="E2E8F0"),
                    bottom=dict(val="single", sz=4, color="E2E8F0"),
                    left=dict(val="single", sz=4, color="E2E8F0"),
                    right=dict(val="single", sz=4, color="E2E8F0")
                )
                p = row_cells[c_idx].paragraphs[0]
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                for run in p.runs:
                    run.font.name = "Calibri"
                    run.font.size = Pt(9)
                    run.font.color.rgb = COLOR_TEXT_MAIN
                if col_widths and c_idx < len(col_widths):
                    row_cells[c_idx].width = Inches(col_widths[c_idx])

        sp_p = doc.add_paragraph()
        sp_p.paragraph_format.space_before = Pt(0)
        sp_p.paragraph_format.space_after = Pt(8)
        return tbl

    print("Building Document Structure...")

    # =========================================================================
    # COVER PAGE
    # =========================================================================
    cp_p_space = doc.add_paragraph()
    cp_p_space.paragraph_format.space_before = Pt(40)

    # Accent Stripe
    p_accent = doc.add_paragraph()
    p_accent.paragraph_format.space_after = Pt(12)
    r_acc = p_accent.add_run("LOGISTICS & FREIGHT MANAGEMENT PLATFORM")
    r_acc.font.name = "Calibri"
    r_acc.font.size = Pt(12)
    r_acc.font.bold = True
    r_acc.font.color.rgb = COLOR_SECONDARY

    # Title
    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_after = Pt(8)
    p_title.paragraph_format.line_spacing = 1.1
    r_title = p_title.add_run("TRANSPORT MANAGEMENT SYSTEM")
    r_title.font.name = "Calibri"
    r_title.font.size = Pt(28)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY

    # Subtitle
    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(36)
    r_sub = p_sub.add_run("Comprehensive Client User Guide & Business Operations Manual\nEnd-to-End Operational Workflows, Fleet Dispatch, Tracking & Financial Controls")
    r_sub.font.name = "Calibri"
    r_sub.font.size = Pt(13)
    r_sub.font.color.rgb = COLOR_TEXT_MUTED

    # Divider bar
    tbl_div = doc.add_table(rows=1, cols=1)
    tbl_div.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_div = tbl_div.cell(0, 0)
    c_div.width = Inches(6.5)
    set_cell_background(c_div, "F7941D")
    set_cell_margins(c_div, top=20, bottom=20, left=0, right=0)
    p_div = c_div.paragraphs[0]
    p_div.paragraph_format.space_before = Pt(0)
    p_div.paragraph_format.space_after = Pt(0)

    p_space2 = doc.add_paragraph()
    p_space2.paragraph_format.space_before = Pt(60)

    # Metadata Box
    meta_data = [
        ["Document Version", "1.0 (Production Release)"],
        ["Target Audience", "Corporate Clients, Logistics Executives, Transporters, Consignors & Fleet Operators"],
        ["System Edition", "Multi-Tenant Enterprise Logistics Suite"],
        ["Release Date", "August 2026"],
        ["Document Classification", "Official Client User Manual & Process Guide"],
        ["Primary Workflow Coverage", "Consignment Lifecycle, Dispatch, Real-Time Tracking, POD & Billing Reconciliation"]
    ]
    create_table(["Metadata Property", "Document Specification"], meta_data, [2.2, 4.3])

    doc.add_page_break()

    # =========================================================================
    # TABLE OF CONTENTS / OUTLINE
    # =========================================================================
    add_h1("Table of Contents")
    toc_items = [
        "1.0 Executive Overview & System Purpose",
        "2.0 Core Business Benefits & Operational Value",
        "3.0 User Roles, Responsibilities & Permission Matrix",
        "4.0 Getting Started, Account Registration & Security",
        "5.0 Executive & Operational Dashboards",
        "6.0 Master Navigation Structure & System Hierarchy",
        "7.0 Organization & Transporter Profile Management",
        "8.0 Nearby Transport Discovery ('Transport Near Me') & Map View",
        "9.0 Customer & Client Account Management",
        "10.0 Shipment Lifecycle, Statuses & State Machine Transitions",
        "11.0 Shipment Creation & Consignment Order Processing",
        "12.0 Fleet Dispatch & Driver Assignment Operations",
        "13.0 Booking Management & Transportation Order Handling",
        "14.0 Complete Fleet Management (Vehicles, Drivers, Maintenance, Fuel & Documents)",
        "15.0 Proof of Delivery (POD) & Document Verification",
        "16.0 Invoicing, Billing & Payment Reconciliation",
        "17.0 Live Consignment Tracking & Real-Time Monitoring",
        "18.0 Business Intelligence Reports & Performance Analytics",
        "19.0 Search, Multi-Tier Filtering, Sorting & Pagination Capabilities",
        "20.0 Automated Notifications System & Alerts",
        "21.0 Activity Audit Logs & Operational Governance",
        "22.0 Subscription Tiers, Plan Quotas & Organization Limits",
        "23.0 Corporate Settings, Banking Setup & White-Label Customization",
        "24.0 End-to-End Real-World Business Scenario",
        "25.0 Step-by-Step Operating Instructions for Daily Tasks",
        "26.0 Business Validations, Input Rules & System Alerts",
        "27.0 Frequently Asked Questions (FAQ)",
        "28.0 Current System Feature Availability Status",
        "29.0 Known Business Limitations & Client Recommendations",
        "30.0 Executive Summary & Operational Conclusion"
    ]
    for item in toc_items:
        add_body(item, space_after=3)

    add_callout("Document Usage Guide", "This guide is structured for commercial executives, operations controllers, billing clerks, dispatchers, and corporate clients. Each section details user-visible actions, mandatory inputs, operational handoffs, and verification steps without any technical complexity.", "note")

    doc.add_page_break()

    # =========================================================================
    # SECTION 1: EXECUTIVE OVERVIEW
    # =========================================================================
    add_h1("1.0 Executive Overview & System Purpose")
    add_body("The Transport Management System is an all-in-one commercial logistics and freight operations platform designed to automate, streamline, and standardize modern cargo operations across organizations, branch networks, independent fleet operators, and enterprise shippers.")
    add_body("In traditional transportation workflows, logistics coordinators face substantial friction: manual phone coordination for truck allocation, delayed consignment manifests, lost physical paper delivery notes, untracked fuel and garage maintenance bills, and slow invoicing cycles that negatively impact cash flow.")
    add_body("This digital platform centralizes every link of the logistics supply chain into a single, unified business workspace:")
    
    add_bullet("Connects business shippers directly with verified, geographically mapped transport providers.", "Consignor-Transporter Connectivity: ")
    add_bullet("Standardizes freight booking with granular sender/receiver details, multi-package dimensions, and tax schedules.", "Consignment Documentation: ")
    add_bullet("Allocates suitable trucks and qualified drivers with real-time duty status tracking.", "Fleet & Driver Dispatch: ")
    add_bullet("Tracks cargo status milestones from initial pickup through transit, local arrival, and final consignee handover.", "Operational Visibility: ")
    add_bullet("Captures high-resolution digital delivery receipts immediately upon delivery to eliminate billing disputes.", "Proof of Delivery (POD) Security: ")
    add_bullet("Generates tax-compliant commercial invoices and manages settlement reconciliations across cash, cheque, and electronic transfers.", "Automated Financial Settlement: ")
    add_bullet("Monitors odometer usage, liters filled, service intervals, vehicle fitness certificates, and road permits with automated expiry alerts.", "Fleet Maintenance & Compliance: ")

    # =========================================================================
    # SECTION 2: CORE BUSINESS BENEFITS
    # =========================================================================
    add_h1("2.0 Core Business Benefits & Operational Value")
    add_body("Implementing the Transport Management System delivers immediate, measurable return on investment across key operational dimensions:")

    benefits_data = [
        ["Operational Velocity", "Eliminates paper-based order logging. Consignments are booked, approved, and dispatched in minutes with zero duplication."],
        ["100% Delivery Proof Accuracy", "Drivers attach digital PODs on delivery, enabling instant billing and reducing dispute reconciliation times by up to 80%."],
        ["Fleet Utilization & Expense Control", "Prevents vehicle idle time, monitors driver duty status, logs every rupee spent on diesel and maintenance, and alerts before vehicle road permits expire."],
        ["Transparent Client Experience", "Corporate clients track consignments via clean visual milestones, receive automated alerts, and download billing manifests directly."],
        ["Audit-Ready Financials", "Every rupee billed and collected is tied directly to verified trip IDs, consignors, and freight manifests for seamless tax accounting."]
    ]
    create_table(["Business Dimension", "Strategic Advantage & Value"], benefits_data, [2.0, 4.5])

    # =========================================================================
    # SECTION 3: USER ROLES & PERMISSION MATRIX
    # =========================================================================
    add_h1("3.0 User Roles, Responsibilities & Permission Matrix")
    add_body("The system enforces a clean multi-tiered role hierarchy ensuring each stakeholder interacts only with relevant business functions:")

    add_h2("3.1 Role Profiles")
    
    add_h3("A. Super Administrator (Platform Owner)")
    add_body("The executive governing entity responsible for platform oversight, onboarded transport companies, subscription billing, and cross-organization operations.")
    add_bullet("Create, review, approve, activate, or suspend transport organizations.")
    add_bullet("Authorize transport companies for public geographic discovery on the interactive map.")
    add_bullet("Assign and adjust organization subscription plans (Starter, Professional, Enterprise) and capacity quotas.")
    add_bullet("View consolidated global operations, global fleet status, and system-wide activity audit trails.")

    add_h3("B. Organization Administrator (Transport Company / Branch Manager)")
    add_body("The primary business user managing daily commercial operations for a specific transport enterprise or branch.")
    add_bullet("Configure company profile, bank accounts, GST/PAN compliance details, and brand themes.")
    add_bullet("Register, verify, and manage corporate customer accounts.")
    add_bullet("Maintain vehicle rosters, driver profiles, fuel logs, service maintenance schedules, and road compliance permits.")
    add_bullet("Review, approve, or reject customer shipment bookings.")
    add_bullet("Dispatch cargo by assigning vehicles and drivers, initiating trip manifests.")
    add_bullet("Verify digital Proof of Delivery documents and close completed shipments.")
    add_bullet("Generate official invoices, record incoming payments, and export executive reports.")

    add_h3("C. Customer (Client / Consignor / Shipper)")
    add_body("Corporate or individual clients who book transportation services and track their goods.")
    add_bullet("Discover verified transporters located nearby using location filters and interactive map views.")
    add_bullet("Submit instant booking inquiries and structured consignment requests.")
    add_bullet("Track live progress of all active, in-transit, and delivered cargo.")
    add_bullet("Access and download digital Proof of Delivery receipts once delivered.")
    add_bullet("View issued invoices, payment history, and maintain company profile information.")

    add_h3("D. Driver (Field Delivery Operator)")
    add_body("The mobile operator responsible for physical transport, status updates, and delivery handover.")
    add_bullet("View assigned shipment manifests, pickup addresses, receiver contact details, and special instructions.")
    add_bullet("Update real-time cargo status milestones (Pickup, In Transit, Out for Delivery, Delivered).")
    add_bullet("Capture and upload digital Proof of Delivery documents directly from the field.")

    add_h2("3.2 Comprehensive Role Permission Matrix")
    matrix_data = [
        ["Platform Organization Setup", "Full Access", "None", "None", "None"],
        ["Subscription Management", "Full Access", "View Own Plan", "None", "None"],
        ["Corporate Profile & Branding", "Full Access", "Full (Own Org)", "None", "None"],
        ["Customer Management", "View All", "Full (Own Org)", "Self Profile", "None"],
        ["Fleet & Compliance Roster", "Global Fleet", "Full (Own Org)", "None", "View Assigned"],
        ["Shipment Booking / Creation", "Global Access", "Full (Own Org)", "Self-Service", "None"],
        ["Dispatch & Fleet Allocation", "Global Access", "Full (Own Org)", "None", "Acknowledge"],
        ["Live Milestone Tracking", "View All", "View (Own Org)", "View Own Goods", "Update Status"],
        ["Proof of Delivery Upload", "Full Access", "Full (Own Org)", "View Own POD", "Upload Assigned"],
        ["Invoicing & Payment Records", "View All", "Full (Own Org)", "View/Pay Own", "None"],
        ["Activity Audit Logging", "Global Trail", "None", "None", "None"]
    ]
    create_table(["Operational Capability", "Super Admin", "Org Admin", "Customer", "Driver"], matrix_data, [2.1, 1.1, 1.1, 1.1, 1.1])

    # =========================================================================
    # SECTION 4: GETTING STARTED & AUTHENTICATION
    # =========================================================================
    add_h1("4.0 Getting Started, Account Registration & Security")
    add_body("Accessing the Transport Management System is straightforward across any modern desktop or mobile web browser.")

    add_h2("4.1 Customer Self-Registration Workflow")
    add_body("1. Navigate to the secure portal link provided by your transport provider.")
    add_body("2. Select 'Create Customer Account'.")
    add_body("3. Enter your Full Name, Business Email Address, Contact Mobile Number, and Secure Password.")
    add_body("4. Enter your unique Organization Code (e.g., 'DIFMO', 'GLOBALEX') provided by your carrier.")
    add_body("5. Submit registration. Once confirmed, you can log in immediately to book shipments.")

    add_h2("4.2 System Login & Session Security")
    add_body("1. Enter registered email address and password.")
    add_body("2. Upon successful authentication, the system determines your role and securely directs you to your customized operational dashboard.")
    add_body("3. Sessions maintain secure encrypted state; logging out immediately revokes workstation access.")

    add_callout("Password Security Tip", "For multi-user corporate terminals, administrators should ensure dispatchers and billing staff log out upon shift completion. In the event of forgotten credentials, organization administrators can reset passwords directly from the user roster.", "note")

    # =========================================================================
    # SECTION 5: EXECUTIVE & OPERATIONAL DASHBOARD
    # =========================================================================
    add_h1("5.0 Executive & Operational Dashboards")
    add_body("The primary workspace provides an executive bird's-eye view of all ongoing transportation activities, financial metrics, and operational bottlenecks.")

    add_h2("5.1 Operational KPI Cards")
    kpi_data = [
        ["Total Shipments", "Total volume of all consignments registered within the organization's scope."],
        ["Pending Approval", "Customer-submitted bookings awaiting administrative validation and pricing acceptance."],
        ["Unassigned", "Approved consignments awaiting vehicle and driver dispatch allocation."],
        ["Active Trips / In Transit", "Cargo currently dispatched on road routes between origin hubs and destinations."],
        ["Out for Delivery", "Shipments that have reached destination distribution centers for last-mile delivery."],
        ["Delivered (Today)", "Consignments successfully handed over to consignees within the current calendar date."],
        ["Delayed Attention", "Consignments where the current date has exceeded the estimated delivery date."]
    ]
    create_table(["KPI Metric Card", "Operational Purpose & Action Required"], kpi_data, [2.0, 4.5])

    add_h2("5.2 Financial Health & Volume Trend Visuals")
    add_bullet("Displays daily booking quantities over the preceding 30 days to highlight operational peaks and capacity trends.", "30-Day Consignment Volume Curve: ")
    add_bullet("Displays graphical distribution across Pending, Assigned, In Transit, Delivered, and Closed states.", "Consignment Status Breakdown Chart: ")
    add_bullet("Real-time aggregation of Total Invoiced Amount, Total Collections Received, and Pending Receivables.", "Financial Balance Meter: ")
    add_bullet("One-click direct links to the 8 most recent consignments with customer name, route, and status badge.", "Recent Consignments Roster: ")
    add_bullet("For Super Administrators, an interactive dropdown allows filtering all analytics by specific transport company or viewing platform-wide consolidated totals.", "Multi-Company Selector: ")

    # =========================================================================
    # SECTION 6: MAIN NAVIGATION STRUCTURE
    # =========================================================================
    add_h1("6.0 Master Navigation Structure & System Hierarchy")
    add_body("The left-hand navigation sidebar provides seamless access to all functional modules depending on the active user role:")

    nav_data = [
        ["Dashboard", "/dashboard", "All Roles", "Executive summaries, KPI metric cards, volume curves, and recent activities."],
        ["Shipments", "/dashboard/admin-shipments", "Org Admin, Super Admin", "Master consignment roster, approval workflows, tracking links, and cargo editing."],
        ["Create Shipment", "/dashboard/shipments/add", "Customer, Org Admin", "Step-by-step consignment creation wizard with sender, receiver, and item specs."],
        ["Transport Near Me", "/dashboard/transport-near-me", "Customer", "Interactive map discovery tool to locate nearby transport companies and request bookings."],
        ["Fleet: Vehicles", "/dashboard/fleet/vehicles", "Org Admin, Super Admin", "Vehicle asset registry, tonnage capacities, brand models, and operational availability."],
        ["Fleet: Drivers", "/dashboard/fleet/drivers", "Org Admin, Super Admin", "Driver profiles, mobile numbers, license numbers, and license expiry monitoring."],
        ["Fleet: Trips", "/dashboard/fleet/trips", "Org Admin, Super Admin", "Dispatch trip logs, scheduled departure dates, route manifests, and active statuses."],
        ["Fleet: Fuel Logs", "/dashboard/fleet/fuel", "Org Admin, Super Admin", "Diesel purchase records, odometer readings, fuel efficiency metrics, and expense tracking."],
        ["Fleet: Maintenance", "/dashboard/fleet/maintenance", "Org Admin, Super Admin", "Vehicle repair histories, service garage records, parts replacement, and cost logs."],
        ["Fleet: Documents", "/dashboard/fleet/documents", "Org Admin, Super Admin", "Vehicle insurance, fitness permits, and PUC compliance certificates with expiry tracking."],
        ["Tracking", "/dashboard/tracking", "All Roles", "Live milestone tracker and delivery status monitoring across all active consignments."],
        ["Clients / Customers", "/dashboard/customers", "Org Admin, Super Admin", "Client corporate accounts roster, contact directories, and active credit statuses."],
        ["Billing: Invoices", "/dashboard/billing/invoices", "Org Admin, Super Admin, Customer", "Commercial freight invoice generation, GST taxation calculation, and PDF receipts."],
        ["Billing: Payments", "/dashboard/billing/payments", "Org Admin, Super Admin, Customer", "Payment recording, collection reconciliations (Cash, Bank, UPI), and receipts."],
        ["Proof of Delivery (POD)", "/dashboard/pod", "Org Admin, Driver, Customer", "Digital POD document verification, image review, and delivery closure authorization."],
        ["Reports & Analytics", "/dashboard/reports", "Org Admin, Super Admin", "Freight volume reports, revenue summaries, and operational export manifests."],
        ["Activity Audit Logs", "/dashboard/activity-logs", "Super Admin", "Security log of user actions, timestamps, and data modifications across the system."],
        ["Organizations", "/dashboard/organizations", "Super Admin", "Company onboardings, public profile approvals, and multi-tenant management."],
        ["Subscriptions", "/dashboard/subscriptions", "Super Admin", "Plan allocations (Starter, Pro, Enterprise), user quotas, and vehicle limits."],
        ["Settings & Branding", "/dashboard/settings", "Org Admin", "Company profile, logo upload, custom color themes, and bank account setup."]
    ]
    create_table(["Menu Section", "Navigation Destination", "Authorized Roles", "Business Functionality"], nav_data, [1.4, 1.4, 1.4, 2.3])

    # =========================================================================
    # SECTION 7: ORGANIZATION & TRANSPORTER MANAGEMENT
    # =========================================================================
    add_h1("7.0 Organization & Transporter Profile Management")
    add_body("Transport organizations are the commercial backbone of the platform. The system allows complete digital onboarding and compliance tracking:")

    add_h2("7.1 Registering & Approving Transporters")
    add_body("1. Super Administrator creates the organization with Company Name, Unique Business Code, Official Email, Phone, and Legal Address.")
    add_body("2. Legal Compliance Data: GSTIN, PAN number, and Corporate Identification Number (CIN) are logged for formal tax verification.")
    add_body("3. Public Transport Discovery Approval: Super Administrator reviews the organization profile and toggles 'Transport Profile Approved'. Once approved, the company appears on the public 'Transport Near Me' map.")

    add_h2("7.2 Operational Capabilities & Service Scope")
    add_bullet("Latitude and longitude coordinates representing the primary fleet depot or booking hub.", "Geographic Operating Location: ")
    add_bullet("Defined municipalities, districts, or interstate routes serviced (e.g., 'Mumbai to Delhi NCR', 'Local Maharashtra').", "Service Coverage Areas: ")
    add_bullet("Full Truck Load (FTL), Part Truck Load (PTL), Containerized, Refrigerated / Cold Chain, Parcel Express.", "Supported Service Types: ")
    add_bullet("Primary contact numbers, corporate email, and one-click direct WhatsApp chat link.", "Instant Customer Communication: ")

    # =========================================================================
    # SECTION 8: NEARBY TRANSPORT DISCOVERY (NEAR ME)
    # =========================================================================
    add_h1("8.0 Nearby Transport Discovery ('Transport Near Me') & Map View")
    add_body("The 'Transport Near Me' module allows customers and consignors to instantly locate and book approved transportation companies operating near their facility.")

    add_h2("8.1 Interactive Discovery Workflow")
    add_body("1. Location Detection: The customer activates location search or inputs a specific pickup address.")
    add_body("2. Distance Radius Filter: Set search radius to 10 km, 25 km, 50 km, or 100 km around the pickup origin.")
    add_body("3. Service & Vehicle Filtering: Filter by Full Truck Load (FTL), Express Parcel, Heavy Tonnage, or Cold Chain.")
    add_body("4. Map Visualization: Transporter depots appear as interactive map pins with distance calculations and driving route estimates.")
    add_body("5. Transporter Profile Card: Displays company name, star rating, verified status, service areas, operating hours, and direct call buttons.")
    add_body("6. Instant Booking Modal: Select 'Book Transporter' to immediately launch a structured booking inquiry specifying pickup date, cargo weight, and destination.")

    add_callout("Customer Advantage", "Consignors no longer need manual phone directories. They can view real-time fleet availability, driving distances, and initiate booking inquiries directly from their screen.", "success")

    # =========================================================================
    # SECTION 9: CUSTOMER & CLIENT ACCOUNT MANAGEMENT
    # =========================================================================
    add_h1("9.0 Customer & Client Account Management")
    add_body("Organization Administrators manage verified client accounts to maintain accurate delivery manifests, billing addresses, and credit terms:")
    add_bullet("Company legal name, primary contact person, mobile number, billing email, and GSTIN.", "Client Corporate Profile: ")
    add_bullet("Registered billing address, city, state, country, and postal pincode.", "Address Directory: ")
    add_bullet("Accounts can be marked 'Active' or 'Inactive' to regulate credit booking permissions.", "Account Status Controls: ")
    add_bullet("Direct association with specific shipment histories, outstanding invoices, and payment manifests.", "Historical Activity: ")

    # =========================================================================
    # SECTION 10: SHIPMENT LIFECYCLE & STATE MACHINE
    # =========================================================================
    add_h1("10.0 Shipment Lifecycle, Statuses & State Machine Transitions")
    add_body("Every consignment follows a strict, tamper-proof state machine to guarantee operational transparency from origin pickup to final financial settlement:")

    lifecycle_steps = [
        ["1. PENDING", "Customer submits a shipment booking request. Freight charges are pending pricing review; no fleet asset is assigned."],
        ["2. UNASSIGNED", "Organization Administrator approves the customer booking or creates the consignment directly. Ready for fleet dispatch."],
        ["3. ASSIGNED", "Specific truck and qualified driver allocated. Official Trip Manifest is auto-generated; vehicle and driver status shift to 'ASSIGNED'."],
        ["4. ACCEPTED", "Assigned driver acknowledges the trip manifest and confirms availability for pickup."],
        ["5. IN_TRANSIT", "Cargo is loaded onto the vehicle and transit commences. Live location tracking and milestone reporting become active."],
        ["6. OUT_FOR_DELIVERY", "Vehicle arrives at destination city / regional distribution hub and is out for final consignee delivery."],
        ["7. DELIVERED", "Goods are physically handed over to the consignee. Receiver sign-off is completed."],
        ["8. POD_UPLOADED", "Driver or dispatcher uploads clear photographic or PDF Proof of Delivery document into the system."],
        ["9. COMPLETED", "Administrator conducts final verification of the uploaded POD and executes delivery closure. Vehicle and driver are automatically released back to 'AVAILABLE' status."],
        ["10. CANCELLED", "Consignment cancelled prior to pickup due to customer request or operational constraint."]
    ]
    create_table(["Lifecycle Milestone", "Operational Definition & System Behavior"], lifecycle_steps, [1.8, 4.7])

    # =========================================================================
    # SECTION 11: SHIPMENT CREATION & CONSIGNMENT ORDERING
    # =========================================================================
    add_h1("11.0 Shipment Creation & Consignment Order Processing")
    add_body("Creating a consignment captures comprehensive freight documentation to prevent transit delays and compliance issues:")

    add_h2("11.1 Consignment Input Sections")
    add_body("1. General Order Information: Booking date, shipment reference code, priority level, and expected delivery date.")
    add_body("2. Sender & Consignor Party: Full business name, contact person, mobile number, pickup address, city, state, pincode, and GSTIN.")
    add_body("3. Receiver & Consignee Party: Destination company name, receiving contact person, delivery address, destination pincode, and contact number.")
    add_body("4. Package Specifications: Package type (Carton, Pallet, Drum, Bag, Wooden Crate), quantity count, actual weight in kilograms/tonnes, volumetric dimensions (L x W x H), and hazardous material declaration.")
    add_body("5. Freight Charges & Billing Schedule: Base freight rate, pickup/loading charges, unloading/handling fees, transit insurance premium, and applicable GST taxation.")

    # =========================================================================
    # SECTION 12: FLEET DISPATCH & DRIVER ASSIGNMENT
    # =========================================================================
    add_h1("12.0 Fleet Dispatch & Driver Assignment Operations")
    add_body("Once a shipment is approved, dispatchers allocate available fleet assets to ensure safe and timely execution:")
    add_bullet("The system presents only vehicles currently in 'AVAILABLE' status with sufficient tonnage capacity.", "Smart Vehicle Selection: ")
    add_bullet("The system presents qualified drivers in 'AVAILABLE' status whose commercial driving licenses are valid and unexpired.", "Driver Verification: ")
    add_bullet("Generating the assignment automatically creates an official Trip Manifest linking the cargo, vehicle, driver, scheduled start date, and origin-destination route.", "Automated Trip Manifest: ")
    add_bullet("Prevents double-booking by instantly marking the chosen vehicle and driver as 'ASSIGNED'.", "Asset Lock: ")

    # =========================================================================
    # SECTION 13: BOOKING MANAGEMENT
    # =========================================================================
    add_h1("13.0 Booking Management & Transportation Order Handling")
    add_body("The booking management interface allows operators to oversee all incoming transport requests:")
    add_bullet("Filter bookings by status: 'Pending Review', 'Confirmed', 'In Transit', 'Completed', or 'Cancelled'.", "Booking Queue: ")
    add_bullet("Inspect customer requests, verify requested pickup dates, evaluate cargo dimensions, and input agreed commercial freight rates.", "Pricing Review: ")
    add_bullet("Accepting converts the booking into an active consignment ready for fleet assignment; rejecting returns an explanatory note to the customer.", "One-Click Confirmation: ")

    # =========================================================================
    # SECTION 14: COMPLETE FLEET MANAGEMENT
    # =========================================================================
    add_h1("14.0 Complete Fleet Management (Vehicles, Drivers, Maintenance, Fuel & Documents)")
    add_body("The Fleet Management suite provides comprehensive asset control to maximize vehicle uptime, ensure regulatory compliance, and control operating expenses.")

    add_h2("14.1 Vehicle Asset Registry")
    add_bullet("Vehicle registration plate number, brand manufacturer, model name, and year of manufacture.", "Identification: ")
    add_bullet("Open Truck, Closed Container, Flatbed, Trailer, Refrigerated Reefer, LCV / Mini Truck.", "Vehicle Types: ")
    add_bullet("Gross vehicle weight rating and net payload carrying capacity (tonnes / kilograms).", "Payload Capacity: ")
    add_bullet("Status badges: 'AVAILABLE', 'ASSIGNED', 'IN_TRANSIT', 'MAINTENANCE', 'INACTIVE'.", "Asset Status: ")

    add_h2("14.2 Driver Profile & License Monitoring")
    add_bullet("Full name, primary mobile number, emergency contact, residential address, and date of joining.", "Driver Details: ")
    add_bullet("Commercial driver license number, issuing authority, and mandatory expiration date.", "License Compliance: ")
    add_bullet("Status badges: 'AVAILABLE', 'ASSIGNED', 'ON_LEAVE', 'INACTIVE'.", "Duty Status: ")

    add_h2("14.3 Fuel Expense & Mileage Tracking")
    add_bullet("Fuel purchase date, odometer reading, quantity in liters, price per liter, total fuel amount, and fuel station location.", "Fuel Logs: ")
    add_bullet("Calculates fuel consumption per kilometer and alerts management to abnormal diesel usage.", "Efficiency Metrics: ")

    add_h2("14.4 Maintenance & Workshop Repair Records")
    add_bullet("Scheduled preventive maintenance, oil change, tyre replacement, brake overhaul, engine repair, and bodywork.", "Service Categories: ")
    add_bullet("Service workshop name, mechanic contact, invoice number, itemized repair cost, and downtime duration.", "Workshop Logs: ")

    add_h2("14.5 Vehicle Document & Regulatory Compliance")
    add_bullet("Insurance Policy, Road Fitness Certificate, National / State Goods Permit, PUC Pollution Certificate, Road Tax Receipt.", "Permit Types: ")
    add_bullet("Automated 30-day early warning alerts highlight documents approaching expiration, preventing impoundment or transit fines.", "Expiry Warning System: ")

    # =========================================================================
    # SECTION 15: PROOF OF DELIVERY (POD)
    # =========================================================================
    add_h1("15.0 Proof of Delivery (POD) & Document Verification")
    add_body("Proof of Delivery (POD) is the legal and commercial confirmation that goods arrived intact and were accepted by the authorized consignee.")
    add_bullet("Drivers or dispatchers upload clear photographs or PDF scans of the physical signed waybill, receiver rubber stamp, or digital signature.", "Direct Document Upload: ")
    add_bullet("Recorded timestamp, delivery agent name, receiver remarks, and damage/shortage declarations.", "Delivery Verification: ")
    add_bullet("Uploading valid POD unlocks the final delivery closure and enables instant billing.", "Billing Clearance: ")
    add_bullet("Consignors, recipients, and billing clerks can view or download the high-resolution POD receipt at any time.", "Instant PDF / Image Download: ")

    # =========================================================================
    # SECTION 16: INVOICING, BILLING & FINANCIAL TRACKING
    # =========================================================================
    add_h1("16.0 Invoicing, Billing & Payment Reconciliation")
    add_body("The financial module transforms completed transportation trips into auditable revenue manifests:")
    add_bullet("Custom company prefix (e.g., 'INV-2026-001'), invoice date, due date, payment terms (e.g., 'Due on Receipt', 'Net 15', 'Net 30').", "Invoice Generation: ")
    add_bullet("Itemized base freight, loading fees, unloading charges, detention charges, transit insurance, and applicable GST taxation.", "Itemized Billing: ")
    add_bullet("Logged against Bank Wire / NEFT / RTGS, UPI Transfer, Cheque, or Cash on Delivery (COD).", "Payment Recording: ")
    add_bullet("Automatic computation of Total Invoiced, Paid Amount, and Remaining Receivables Balance.", "Outstanding Balances: ")
    add_bullet("Generate official client-ready invoices complete with company logo, tax identifiers, bank account details, and payment instructions.", "Printable PDF Manifest: ")

    # =========================================================================
    # SECTION 17: LIVE CONSIGNMENT TRACKING
    # =========================================================================
    add_h1("17.0 Live Consignment Tracking & Real-Time Monitoring")
    add_body("The live tracking interface gives all stakeholders full visibility over freight movements:")
    add_bullet("Visual progression across Booked, Dispatched, In Transit, Out for Delivery, and Delivered.", "Milestone Stepper: ")
    add_bullet("Clear display of pickup address, transit route, destination location, and scheduled arrival timeline.", "Route Information: ")
    add_bullet("Displays assigned vehicle registration number and driver mobile contact for immediate coordination.", "Fleet Contact: ")

    # =========================================================================
    # SECTION 18: REPORTS & BUSINESS INTELLIGENCE
    # =========================================================================
    add_h1("18.0 Business Intelligence Reports & Performance Analytics")
    add_body("The reporting engine empowers management to make informed commercial and fleet decisions:")
    add_bullet("Total cargo volume, completed deliveries, delayed shipments, and on-time delivery percentages.", "Shipment Operations Summary: ")
    add_bullet("Total revenue generated, collections received, outstanding customer aging, and gross revenue per route.", "Financial Revenue Report: ")
    add_bullet("Active days on road, kilometers logged, fuel efficiency, and individual driver delivery success rates.", "Fleet & Driver Performance: ")
    add_bullet("Date range selectors, customer filters, organization filters, and status criteria.", "Multi-Dimensional Filters: ")

    # =========================================================================
    # SECTION 19: SEARCH, FILTERS & PAGINATION
    # =========================================================================
    add_h1("19.0 Search, Multi-Tier Filtering, Sorting & Pagination")
    add_body("Every master table across the system includes advanced data discovery tools:")
    add_bullet("Instantly locate records by Consignment ID, Tracking Number, Customer Name, Vehicle Number, Driver Name, or Invoice Reference.", "Global Keyword Search: ")
    add_bullet("Filter by Status ('PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'), Date Ranges, or Specific Branch.", "Structured Filters: ")
    add_bullet("Clean pagination controls handle large enterprise datasets smoothly with 20, 50, or 100 records per page.", "Pagination & Density: ")

    # =========================================================================
    # SECTION 20 & 21: NOTIFICATIONS & AUDIT LOGS
    # =========================================================================
    add_h1("20.0 Automated Notifications System & Alerts")
    add_body("The platform features a real-time notification bell in the master navigation header:")
    add_bullet("Dispatched when a customer books a consignment, an assignment is created, or a shipment is delivered.", "Operational Alerts: ")
    add_bullet("Highlights vehicle insurance or driver license expiration dates 30 days in advance.", "Compliance Warnings: ")
    add_bullet("One-click navigation directly to the affected consignment, vehicle, or invoice.", "Actionable Links: ")

    add_h1("21.0 Activity Audit Logs & Operational Governance")
    add_body("Super Administrators maintain access to an immutable activity audit log tracking every critical business event:")
    add_bullet("Exact date and time of execution.", "Timestamp: ")
    add_bullet("User identity, email, and assigned business role.", "Actor: ")
    add_bullet("Operation performed (e.g., 'CREATE_SHIPMENT', 'ASSIGN_FLEET', 'UPLOAD_POD', 'RECORD_PAYMENT').", "Action Category: ")
    add_bullet("Specific fields updated and previous vs. new values.", "Modification Details: ")

    # =========================================================================
    # SECTION 22: SUBSCRIPTION TIERS & PLAN ENFORCEMENT
    # =========================================================================
    add_h1("22.0 Subscription Tiers, Plan Quotas & Organization Limits")
    add_body("The multi-tenant architecture enforces capacity and quota limits according to the organization's subscription tier:")

    sub_data = [
        ["Starter Tier", "1 Admin Account", "5 Staff / Client Accounts", "Up to 5 Registered Vehicles", "Up to 100 Shipments / Month"],
        ["Professional Tier", "3 Admin Accounts", "25 Staff / Client Accounts", "Up to 25 Registered Vehicles", "Up to 500 Shipments / Month"],
        ["Enterprise Tier", "Unlimited Admins", "Unlimited User Accounts", "Unlimited Vehicle Fleet", "Unlimited Monthly Volume"]
    ]
    create_table(["Subscription Plan", "Admin Quota", "User Account Quota", "Fleet Vehicle Capacity", "Monthly Volume Limit"], sub_data, [1.5, 1.2, 1.3, 1.3, 1.2])
    add_body("If an organization reaches its active vehicle or shipment quota, the system prompts the administrator to upgrade the subscription before onboarding additional assets.")

    # =========================================================================
    # SECTION 23: SETTINGS & CUSTOM BRANDING
    # =========================================================================
    add_h1("23.0 Corporate Settings, Banking Setup & White-Label Customization")
    add_body("Organization Administrators can fully personalize their company workspace:")
    add_bullet("Official registered company name, contact phone, billing email, legal address, and tax IDs (GST/PAN).", "Company Profile: ")
    add_bullet("Upload high-resolution corporate logo and browser favicon for customized documentation and headers.", "Corporate Logo & Favicon: ")
    add_bullet("Configure signature primary, secondary, and accent color themes reflecting corporate identity.", "Brand Palette Customization: ")
    add_bullet("Bank name, account number, IFSC code, branch name, and standard payment terms printed on all invoices.", "Banking & Settlement Details: ")

    # =========================================================================
    # SECTION 24: REAL-WORLD BUSINESS SCENARIO
    # =========================================================================
    add_h1("24.0 End-to-End Real-World Business Scenario")
    add_body("To demonstrate practical system operation, consider the following commercial freight scenario:")

    add_callout("Scenario Context", "Apex Manufacturing Ltd. (Consignor) needs to transport 50 cartons (2,500 kg) of industrial machinery parts from Mumbai, Maharashtra to Zenith Auto Corp in Gurgaon, Haryana.", "note")

    add_body("1. Booking Initiation: Apex Manufacturing logs into the portal, opens 'Transport Near Me', selects verified carrier 'Difmo Logistics', and submits an FTL booking request.")
    add_body("2. Operational Review & Pricing: Difmo Logistics operations manager reviews cargo specifications (2,500 kg, machinery parts), applies base freight of ₹48,000 + 18% GST, and approves the booking.")
    add_body("3. Fleet Allocation: Dispatcher selects available 16-foot closed container truck (MH-04-AB-1234) and qualified driver Rajesh Kumar (DL valid till 2028). Trip manifest TM-9082 is generated.")
    add_body("4. Loading & Transit: Driver acknowledges the trip, loads 50 cartons in Mumbai, and commences the trip. System milestone updates to 'IN_TRANSIT'. Both carrier and consignor monitor milestone progress.")
    add_body("5. Arrival & Delivery: The truck reaches Gurgaon distribution hub ('OUT_FOR_DELIVERY') and delivers to Zenith Auto Corp ('DELIVERED').")
    add_body("6. POD Upload: Driver captures signed physical delivery note with receiving stamp and uploads via mobile interface ('POD_UPLOADED').")
    add_body("7. Completion & Asset Release: Dispatcher verifies the digital POD and closes shipment ('COMPLETED'). The truck and driver immediately become 'AVAILABLE' for return load dispatch.")
    add_body("8. Invoicing & Settlement: System generates Invoice INV-2026-089 for ₹56,640 including GST. Apex Manufacturing settles via NEFT; payment is recorded and receipt issued.")

    # =========================================================================
    # SECTION 25: STEP-BY-STEP OPERATING INSTRUCTIONS
    # =========================================================================
    add_h1("25.0 Step-by-Step Operating Instructions for Daily Tasks")

    add_h2("Task 1: How to Create a Consignment (Shipment)")
    add_body("1. Open left navigation and select 'Create Shipment'.")
    add_body("2. Fill in Sender details: Company Name, Pickup Address, City, State, Pincode, Mobile Number.")
    add_body("3. Fill in Receiver details: Destination Company Name, Delivery Address, Pincode, Contact Person.")
    add_body("4. Enter Package details: Package Type, Quantity, Weight (kg), and Dimensions.")
    add_body("5. Enter Freight Rate and Charges.")
    add_body("6. Review summary and click 'Create Shipment'. Consignment appears in the master queue.")

    add_h2("Task 2: How to Dispatch a Vehicle and Driver")
    add_body("1. Open 'Shipments' and locate the unassigned consignment.")
    add_body("2. Click 'Assign Fleet'.")
    add_body("3. Select an available vehicle from the dropdown list.")
    add_body("4. Select an available driver with valid license.")
    add_body("5. Set scheduled departure date and click 'Confirm Dispatch'.")

    add_h2("Task 3: How to Upload and Verify Proof of Delivery (POD)")
    add_body("1. Navigate to 'Proof of Delivery (POD)' or open the delivered shipment.")
    add_body("2. Click 'Upload POD Document'.")
    add_body("3. Select image (JPG/PNG) or PDF scan of the signed delivery document.")
    add_body("4. Enter receiver remarks and delivery confirmation date.")
    add_body("5. Click 'Submit POD'. Status updates to 'POD Uploaded'.")

    add_h2("Task 4: How to Generate an Invoice and Record Payment")
    add_body("1. Open 'Billing > Invoices' and select 'Create Invoice'.")
    add_body("2. Select customer and choose associated completed shipment.")
    add_body("3. Verify line items, tax calculations, and payment terms. Click 'Generate Invoice'.")
    add_body("4. When funds are received, open 'Billing > Payments' and select 'Record Payment'.")
    add_body("5. Input payment amount, payment method (Bank/UPI/Cash), and reference transaction number.")

    # =========================================================================
    # SECTION 26: BUSINESS VALIDATIONS & DATA CONSTRAINTS
    # =========================================================================
    add_h1("26.0 Business Validations, Input Rules & System Alerts")
    add_body("The system incorporates proactive operational validation to prevent data entry errors:")

    val_data = [
        ["Missing Mandatory Sender / Receiver Info", "System highlights required fields (Name, Mobile, Address, Pincode) and prevents submission."],
        ["Over-Capacity Vehicle Allocation", "System validates consignment weight against vehicle payload capacity to prevent road safety violations."],
        ["Expired Driver License Dispatch", "System blocks driver selection if commercial driving license has passed expiration date."],
        ["Expired Vehicle Compliance Permits", "Dashboard highlights vehicles with expired fitness or insurance permits in red."],
        ["Duplicate Organization Code", "System enforces uniqueness on organization business codes during company onboarding."],
        ["Exceeded Subscription Quota", "System alerts administrator when active vehicles or shipments reach plan threshold."]
    ]
    create_table(["Operational Constraint", "System Validation Behavior & User Guidance"], val_data, [2.2, 4.3])

    # =========================================================================
    # SECTION 27: FREQUENTLY ASKED QUESTIONS (FAQ)
    # =========================================================================
    add_h1("27.0 Frequently Asked Questions (FAQ)")

    faq_list = [
        ("How does a customer find nearby transport providers?",
         "Customers navigate to 'Transport Near Me', allow location access or input a pickup city, set a search radius (e.g., 25 km), and review available transport companies with distance and driving route details."),
        
        ("Can a customer directly book a vehicle without approval?",
         "Customer booking requests enter 'PENDING' status for commercial review. The transport company reviews cargo dimensions and pricing before confirming the booking."),
        
        ("What happens to vehicle and driver status after delivery is closed?",
         "When the administrator confirms the uploaded POD and marks the shipment 'COMPLETED', the system automatically resets the vehicle and driver status back to 'AVAILABLE'."),
        
        ("Can we generate GST-compliant invoices directly from the system?",
         "Yes. The billing module automatically calculates base freight, ancillary fees, and applicable GST taxation, generating printable PDF manifests with your company logo and bank details."),
        
        ("What formats are supported for Proof of Delivery uploads?",
         "The system supports PDF documents as well as high-resolution digital images (JPG, PNG, JPEG)."),
        
        ("How do early compliance warnings work for vehicles and drivers?",
         "The system monitors document expiry dates and displays warning badges on dashboard cards and notifications 30 days prior to insurance, fitness, or license expiration."),
        
        ("Can an organization customize the color scheme and branding of the portal?",
         "Yes. Organization administrators can upload their corporate logo, set browser titles, and select custom color themes under 'Settings & Branding'."),
        
        ("What payment methods can be recorded in the system?",
         "Payments can be recorded against Bank Wire / NEFT / RTGS, UPI Transfers, Cheques, or Cash on Delivery (COD).")
    ]

    for q, a in faq_list:
        add_h3(f"Q: {q}")
        add_body(a, space_after=6)

    # =========================================================================
    # SECTION 28: CURRENT FEATURE AVAILABILITY STATUS
    # =========================================================================
    add_h1("28.0 Current System Feature Availability Status")
    add_body("Below is the verified operational status of all platform modules:")

    status_matrix = [
        ["Authentication & User Accounts", "Available", "Full self-registration, secure login, role routing, and profile updates."],
        ["Executive Dashboard & Analytics", "Available", "Real-time KPI metric cards, volume curves, status charts, and recent shipments."],
        ["Consignment / Shipment Management", "Available", "Comprehensive order creation, party directories, multi-package specs, and pricing."],
        ["Fleet & Driver Dispatch", "Available", "Vehicle and driver assignment, trip manifest generation, and asset lock."],
        ["Transport Near Me & Interactive Map", "Available", "Location discovery, distance radius filtering, service filters, and booking modal."],
        ["Fleet Compliance & Maintenance", "Available", "Vehicle documents, insurance/fitness tracking, fuel logs, and service records."],
        ["Proof of Delivery (POD)", "Available", "Document upload, receiver verification, image preview, and delivery closure."],
        ["Invoicing & Payment Reconciliation", "Available", "Invoice generation, GST tax computation, payment recording, and balance tracking."],
        ["Live Milestone Tracking", "Available", "Visual milestone progression and delivery timeline monitoring."],
        ["Business Intelligence Reports", "Available", "Exportable shipment summaries, revenue analytics, and fleet utilization logs."],
        ["Organization Branding & Settings", "Available", "Company profiles, logo/favicon upload, custom color themes, and bank details."],
        ["Activity Audit Logging", "Available", "Tamper-proof system-wide audit log for administrative governance."]
    ]
    create_table(["Functional System Module", "Deployment Status", "Operational Scope & Capabilities"], status_matrix, [2.0, 1.4, 3.1])

    # =========================================================================
    # SECTION 29: KNOWN LIMITATIONS & RECOMMENDATIONS
    # =========================================================================
    add_h1("29.0 Known Business Limitations & Client Recommendations")

    add_h2("29.1 Current Operational Considerations")
    add_bullet("Accurate discovery on the 'Transport Near Me' map requires users to grant browser location permissions or enter explicit municipal addresses.", "Geographic Location Permission: ")
    add_bullet("Transporters must complete their physical depot coordinates in 'Settings' before appearing on the public customer discovery map.", "Depot Coordinate Configuration: ")
    add_bullet("Ensure drivers upload legible, high-contrast photos of physical delivery notes to expedite billing clearance.", "POD Document Legibility: ")

    add_h2("29.2 Recommended Next Steps & Roadmap Enhancements")
    add_bullet("Implement automated customer and driver SMS / WhatsApp notifications for instant pickup and delivery milestone alerts.", "SMS / WhatsApp Gateway Integration: ")
    add_bullet("Integrate with state E-Way Bill electronic filing systems for automated transit permit generation.", "Government E-Way Bill Integration: ")
    add_bullet("Equip fleet vehicles with hardware GPS devices for automated real-time location coordinate streaming.", "Hardware GPS Telematics: ")

    # =========================================================================
    # SECTION 30: EXECUTIVE SUMMARY & CONCLUSION
    # =========================================================================
    add_h1("30.0 Executive Summary & Operational Conclusion")
    add_body("The Transport Management System delivers an enterprise-grade, comprehensive digital ecosystem for transportation organizations, fleet managers, drivers, and commercial shippers.")
    add_body("By uniting consignment booking, nearby transport discovery, fleet compliance, dispatch control, digital Proof of Delivery, and invoice reconciliation into one collaborative workspace, the platform drives maximum operational efficiency, eliminates paperwork, accelerates cash flow, and delivers superior service transparency.")

    # Save document
    output_filename = "Transport_Management_System_Client_User_Guide.docx"
    output_path = os.path.abspath(output_filename)
    doc.save(output_path)
    print(f"Successfully generated: {output_path}")

if __name__ == "__main__":
    create_client_guide()
