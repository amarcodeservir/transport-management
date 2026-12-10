import Shipment from "../model/Shipment.js";
import Invoice from "../model/Invoice.js";
import Payment from "../model/Payment.js";

const csvCell = (val) => {
  const str = String(val ?? "");
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const csvRow = (cells) => cells.map(csvCell).join(",");

const buildReportData = async (req) => {
  const fromDate = req.query.from ? new Date(req.query.from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const toDate = req.query.to ? new Date(req.query.to) : new Date();
  toDate.setHours(23, 59, 59, 999);

  const filter = { created_at: { $gte: fromDate, $lte: toDate } };
  if (req.user?.role !== "super_admin") {
    filter.organization_id = req.user?.organization_id;
  }

  const shipments = await Shipment.find(filter);

  const total_shipments = shipments.length;
  const total_weight = shipments.reduce((sum, s) => sum + (s.weight || 0), 0);
  const delivered_shipments = shipments.filter((s) => ["DELIVERED", "POD_UPLOADED", "COMPLETED"].includes(s.current_status)).length;
  const in_transit_shipments = shipments.filter((s) => s.current_status === "IN_TRANSIT").length;
  const active_shipments = shipments.filter((s) => ["PENDING", "UNASSIGNED", "ASSIGNED", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(s.current_status)).length;

  const statusMap = {};
  shipments.forEach((s) => {
    const st = s.current_status || "UNKNOWN";
    statusMap[st] = (statusMap[st] || 0) + 1;
  });
  const statuses = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

  const routeMap = {};
  shipments.forEach((s) => {
    const key = `${s.origin || "-"}|${s.destination || "-"}`;
    if (!routeMap[key]) {
      routeMap[key] = { origin: s.origin || "-", destination: s.destination || "-", shipments: 0, delivered: 0 };
    }
    routeMap[key].shipments += 1;
    if (["DELIVERED", "POD_UPLOADED", "COMPLETED"].includes(s.current_status)) {
      routeMap[key].delivered += 1;
    }
  });
  const routes = Object.values(routeMap).sort((a, b) => b.shipments - a.shipments).slice(0, 8);

  const invoiceFilter = { created_at: { $gte: fromDate, $lte: toDate } };
  if (req.user?.role !== "super_admin") {
    invoiceFilter.organization_id = req.user?.organization_id;
  }
  const invoices = await Invoice.find(invoiceFilter);
  const invoice_count = invoices.length;
  const invoiced_amount = invoices.reduce((sum, i) => sum + (i.total_amount || 0), 0);
  const paid_invoice_amount = invoices.filter((i) => i.status === "PAID").reduce((sum, i) => sum + (i.total_amount || 0), 0);

  const paymentFilter = { payment_date: { $gte: fromDate, $lte: toDate }, status: "COMPLETED" };
  if (req.user?.role !== "super_admin") paymentFilter.organization_id = req.user?.organization_id;
  const payments = await Payment.find(paymentFilter);
  const collected_amount = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  return {
    range: { from: fromDate.toISOString().slice(0, 10), to: toDate.toISOString().slice(0, 10) },
    kpis: {
      total_shipments,
      total_weight,
      delivered_shipments,
      in_transit_shipments,
      active_shipments,
      invoice_count,
      invoiced_amount,
      paid_invoice_amount,
      collected_amount,
    },
    statuses,
    routes,
    shipments,
    invoices,
    payments,
  };
};

export const getReportSummary = async (req, res) => {
  try {
    const { range, kpis, statuses, routes } = await buildReportData(req);
    res.json({
      success: true,
      data: { range, kpis, statuses, routes },
    });
  } catch (error) {
    console.error("Reports error:", error);
    res.status(500).json({ success: false, message: "Failed to generate report", error: error.message });
  }
};

export const exportReportCsv = async (req, res) => {
  try {
    const { range, kpis, statuses, routes, shipments, invoices, payments } = await buildReportData(req);

    const lines = [
      csvRow(["Report Period", `${range.from} to ${range.to}`]),
      "",
      csvRow(["Summary KPIs", "Value"]),
      csvRow(["Total Shipments", kpis.total_shipments]),
      csvRow(["Delivered Shipments", kpis.delivered_shipments]),
      csvRow(["In Transit Shipments", kpis.in_transit_shipments]),
      csvRow(["Active Shipments", kpis.active_shipments]),
      csvRow(["Total Weight (kg)", Number(kpis.total_weight || 0).toFixed(2)]),
      csvRow(["Invoice Count", kpis.invoice_count]),
      csvRow(["Invoiced Amount", Number(kpis.invoiced_amount || 0).toFixed(2)]),
      csvRow(["Paid Invoice Amount", Number(kpis.paid_invoice_amount || 0).toFixed(2)]),
      csvRow(["Collected Amount", Number(kpis.collected_amount || 0).toFixed(2)]),
      "",
      csvRow(["Shipment Status", "Count"]),
      ...statuses.map((s) => csvRow([s.status, s.count])),
      "",
      csvRow(["Top Routes - Origin", "Destination", "Shipments", "Delivered"]),
      ...routes.map((r) => csvRow([r.origin, r.destination, r.shipments, r.delivered])),
      "",
      csvRow(["Shipments - Number", "Tracking Number", "Origin", "Destination", "Weight", "Status"]),
      ...shipments.map((s) => csvRow([s.shipment_number, s.tracking_number, s.origin || "-", s.destination || "-", s.weight || 0, s.current_status])),
      "",
      csvRow(["Invoices - Number", "Invoice Date", "Subtotal", "Tax", "Discount", "Total Amount", "Status"]),
      ...invoices.map((i) => csvRow([
        i.invoice_number,
        i.invoice_date ? new Date(i.invoice_date).toISOString().slice(0, 10) : "-",
        Number(i.subtotal || 0).toFixed(2),
        Number(i.tax_amount || 0).toFixed(2),
        Number(i.discount_amount || 0).toFixed(2),
        Number(i.total_amount || 0).toFixed(2),
        i.status,
      ])),
      "",
      csvRow(["Payments - Date", "Method", "Reference", "Amount", "Status"]),
      ...payments.map((p) => csvRow([
        p.payment_date ? new Date(p.payment_date).toISOString().slice(0, 10) : "-",
        p.payment_method,
        p.reference_number || "-",
        Number(p.amount || 0).toFixed(2),
        p.status,
      ])),
    ];

    const csv = lines.join("\r\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="transport-report-${range.from}-to-${range.to}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error("Reports CSV export error:", error);
    res.status(500).json({ success: false, message: "Failed to export report CSV", error: error.message });
  }
};
