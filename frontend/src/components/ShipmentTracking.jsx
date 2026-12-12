import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileCheck2,
  IndianRupee,
  Loader2,
  MapPin,
  ReceiptText,
  Search,
  Truck,
  WalletCards,
  X,
} from "lucide-react";
import { getShipments } from "../services/api.js/shipmentService.js";
import { createPayment, getPaymentInvoices } from "../services/api.js/paymentService.js";
import { getInvoiceTemplate } from "../services/api.js/invoiceService.js";
import { getPodFile } from "../services/api.js/podService.js";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const labelStatus = (value) =>
  String(value || "PENDING")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const statusTones = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/15",
  UNASSIGNED: "bg-slate-100 text-slate-700 ring-slate-500/15",
  ASSIGNED: "bg-blue-50 text-blue-700 ring-blue-600/15",
  IN_TRANSIT: "bg-violet-50 text-violet-700 ring-violet-600/15",
  OUT_FOR_DELIVERY: "bg-orange-50 text-orange-700 ring-orange-600/15",
  DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  POD_UPLOADED: "bg-teal-50 text-teal-700 ring-teal-600/15",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  CANCELLED: "bg-red-50 text-red-700 ring-red-600/15",
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "-";

const POD_FILE_PREFIX = "/api/pod/files/";

const getPodFilename = (value) => {
  const reference = String(value || "").trim();
  if (!reference.startsWith(POD_FILE_PREFIX)) return null;
  try {
    return decodeURIComponent(reference.slice(POD_FILE_PREFIX.length));
  } catch {
    return null;
  }
};

const isValidExternalPodUrl = (value) => {
  try {
    const parsed = new URL(String(value || "").trim());
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const paymentDefaults = { payment_method: "UPI", reference_number: "" };

export default function ShipmentTracking() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const user = useMemo(() => JSON.parse(localStorage.getItem("user") || "null"), []);
  const [shipments, setShipments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState(initialSearch);
  const [query, setQuery] = useState(initialSearch);
  const [loading, setLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [viewingInvoiceId, setViewingInvoiceId] = useState(null);
  const [viewingPodId, setViewingPodId] = useState(null);
  const [paymentForm, setPaymentForm] = useState(paymentDefaults);
  const [savingPayment, setSavingPayment] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get("search");
    if (paramSearch !== null) {
      setSearch(paramSearch);
      setQuery(paramSearch);
    }
  }, [searchParams]);

  const fetchShipments = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const response = await getShipments({ search: query, page: 1, limit: 200 });
      setShipments(response.shipments || response.data || []);
    } catch (error) {
      setShipments([]);
      toast.error(error.response?.data?.message || "Unable to load shipments.");
    } finally {
      setLoading(false);
    }
  }, [query, user?.id]);

  const fetchInvoices = useCallback(async () => {
    if (!user?.id) return;
    try {
      const response = await getPaymentInvoices();
      setInvoices(response.data || []);
    } catch {
      setInvoices([]);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const invoicesByShipment = useMemo(
    () => new Map(invoices.map((invoice) => [String(invoice.shipment_id), invoice])),
    [invoices],
  );

  const startPayment = (invoice) => {
    setSelectedInvoice(invoice);
    setPaymentForm(paymentDefaults);
  };

  const closePayment = () => {
    if (savingPayment) return;
    setSelectedInvoice(null);
    setPaymentForm(paymentDefaults);
  };

  const viewInvoice = async (invoice) => {
    const popup = window.open("", "_blank", "width=900,height=1000");
    if (!popup) {
      toast.error("Popup blocked. Please allow popups in your browser settings.");
      return;
    }
    popup.document.write("<p style='font-family:Inter,Arial,sans-serif;padding:24px'>Loading invoice...</p>");
    setViewingInvoiceId(invoice.invoice_id);
    try {
      const html = await getInvoiceTemplate(invoice.invoice_id);
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
    } catch (error) {
      popup.close();
      toast.error(error.response?.data?.message || "Unable to load invoice.");
    } finally {
      setViewingInvoiceId(null);
    }
  };

  const handlePodAction = async (shipment, download = false) => {
    const podRef = shipment.pod_document_url || shipment.pod_url;
    if (!podRef) {
      toast.error("No POD document file is attached to this shipment yet.");
      return;
    }
    if (isValidExternalPodUrl(podRef)) {
      if (download) {
        const anchor = document.createElement("a");
        anchor.href = podRef;
        anchor.download = `POD-${shipment.shipment_number || shipment.id}`;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.click();
      } else {
        window.open(podRef, "_blank", "noopener,noreferrer");
      }
      return;
    }

    const filename = getPodFilename(podRef);
    if (!filename) {
      toast.error("Valid POD document is not available.");
      return;
    }

    const viewer = !download ? window.open("", "_blank") : null;
    setViewingPodId(shipment.id);
    try {
      const blob = await getPodFile(filename);
      const objectUrl = URL.createObjectURL(blob);
      if (download || !viewer) {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = filename;
        if (!download) {
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
        }
        anchor.click();
      } else {
        viewer.opener = null;
        viewer.location.replace(objectUrl);
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (error) {
      viewer?.close();
      toast.error(error.response?.data?.message || "Unable to open POD document.");
    } finally {
      setViewingPodId(null);
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!selectedInvoice) return;
    const reference = paymentForm.reference_number.trim();
    if (!reference) {
      toast.error("Please enter a transaction reference.");
      return;
    }

    setSavingPayment(true);
    try {
      await createPayment({
        invoice_id: selectedInvoice.invoice_id,
        amount: Number(selectedInvoice.balance_amount || 0),
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: paymentForm.payment_method,
        reference_number: reference,
        notes: "Customer payment from shipment tracking",
      });
      toast.success("Payment recorded successfully. Invoice marked as paid.");
      setSelectedInvoice(null);
      setPaymentForm(paymentDefaults);
      await fetchInvoices();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save payment.");
    } finally {
      setSavingPayment(false);
    }
  };

  const paymentModal = selectedInvoice
    ? createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-5 backdrop-blur-sm">
          <form
            onSubmit={submitPayment}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pay-invoice-title"
            className="ui-modal max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white"
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-500">Secure payment</p>
                <h2 id="pay-invoice-title" className="mt-1 text-2xl font-bold text-slate-900">
                  Pay Invoice
                </h2>
                <p className="mt-1 text-sm text-slate-500 tabular-nums">
                  {selectedInvoice.invoice_number} · Shipment #{selectedInvoice.shipment_number}
                </p>
              </div>
              <button
                type="button"
                onClick={closePayment}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close payment"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <section className="rounded-2xl bg-slate-900 p-5 text-white tabular-nums">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Amount payable</p>
                <p className="mt-2 text-3xl font-black">{money(selectedInvoice.balance_amount)}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-slate-400">Invoice total</p>
                    <p className="mt-1 font-bold">{money(selectedInvoice.total_amount)}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-slate-400">Already paid</p>
                    <p className="mt-1 font-bold text-emerald-300">{money(selectedInvoice.paid_amount)}</p>
                  </div>
                </div>
              </section>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Payment method *
                </span>
                <div className="relative">
                  <CreditCard size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={paymentForm.payment_method}
                    onChange={(event) =>
                      setPaymentForm((current) => ({ ...current, payment_method: event.target.value }))
                    }
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CARD">Debit / Credit Card</option>
                  </select>
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Transaction reference *
                </span>
                <input
                  required
                  value={paymentForm.reference_number}
                  onChange={(event) =>
                    setPaymentForm((current) => ({ ...current, reference_number: event.target.value }))
                  }
                  placeholder="UPI / UTR / transaction ID"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                />
                <span className="mt-2 block text-xs text-slate-400">
                  Enter the transaction reference from your completed payment.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                disabled={savingPayment}
                onClick={closePayment}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPayment}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer tabular-nums"
              >
                {savingPayment ? <Loader2 size={17} className="animate-spin" /> : <WalletCards size={17} />}
                {savingPayment ? "Processing..." : `Pay ${money(selectedInvoice.balance_amount)}`}
              </button>
            </div>
          </form>
        </div>,
        document.body,
      )
    : null;

  return (
    <React.Fragment>
      <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1600px] space-y-6">
          <section>
            <p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-500">
              <MapPin size={14} /> Customer tracking
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Shipment Tracking &amp; Payment
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track live shipment progress, view proof of delivery, and pay issued invoices.
            </p>
          </section>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(search.trim());
            }}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <label className="relative">
                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by AWB, shipment number, origin, or destination"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 cursor-pointer"
              >
                Search
              </button>
            </div>
          </form>

          <section className="space-y-4">
            {loading ? (
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <div className="text-center">
                  <Loader2 className="mx-auto animate-spin text-orange-500" />
                  <p className="mt-3 text-sm text-slate-500">Loading shipments...</p>
                </div>
              </div>
            ) : shipments.length === 0 ? (
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <div>
                  <Truck size={32} className="mx-auto text-slate-300" />
                  <h2 className="mt-4 font-bold text-slate-800">No shipments found</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Tracking details will appear here once your shipment is processed.
                  </p>
                </div>
              </div>
            ) : (
              shipments.map((shipment) => {
                const invoice = invoicesByShipment.get(String(shipment.id));
                const status = String(shipment.current_status || "PENDING").toUpperCase();
                const balance = Number(invoice?.balance_amount || 0);
                const isPaid = Boolean(invoice) && (invoice.status === "PAID" || balance <= 0.01);
                const podRef = shipment.pod_document_url || shipment.pod_url;
                const hasPodStatus = Boolean(podRef) || ["POD_UPLOADED", "COMPLETED"].includes(status);
                const displayAmount = invoice?.total_amount ?? shipment.total_amount ?? shipment.total_charges;

                return (
                  <article key={shipment.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                          <Truck size={21} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                            AWB / Tracking number
                          </p>
                          <h2 className="mt-1 truncate text-xl font-bold text-slate-900 tabular-nums">
                            {shipment.tracking_number || shipment.shipment_number}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            Shipment #{shipment.shipment_number}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`self-start rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
                          statusTones[status] || statusTones.PENDING
                        }`}
                      >
                        {labelStatus(status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                          <MapPin size={13} /> Route
                        </p>
                        <p className="mt-2 text-sm font-semibold text-slate-700">
                          {shipment.origin || "-"} → {shipment.destination || "-"}
                        </p>
                      </div>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                          <CalendarDays size={13} /> Booking
                        </p>
                        <p className="mt-2 text-sm font-semibold text-slate-700 tabular-nums">
                          {formatDate(shipment.booking_date)}
                        </p>
                      </div>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                          <ReceiptText size={13} /> Invoice
                        </p>
                        {invoice ? (
                          <button
                            type="button"
                            disabled={viewingInvoiceId === invoice.invoice_id}
                            onClick={() => viewInvoice(invoice)}
                            className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                          >
                            {viewingInvoiceId === invoice.invoice_id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <ReceiptText size={14} />
                            )}
                            View Invoice
                          </button>
                        ) : (
                          <p className="mt-2 text-sm font-semibold text-slate-700">
                            {status === "COMPLETED" ? "Invoice pending" : "After completion"}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                          <FileCheck2 size={13} /> Proof of Delivery
                        </p>
                        {hasPodStatus ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!podRef || viewingPodId === shipment.id}
                              onClick={() => handlePodAction(shipment, false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-100 disabled:opacity-50 cursor-pointer"
                            >
                              {viewingPodId === shipment.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <FileCheck2 size={13} />
                              )}
                              {podRef ? "View POD" : "POD Recorded"}
                            </button>
                            {podRef && (
                              <button
                                type="button"
                                disabled={viewingPodId === shipment.id}
                                onClick={() => handlePodAction(shipment, true)}
                                title="Download POD"
                                aria-label={`Download POD for shipment ${shipment.shipment_number}`}
                                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                              >
                                <Download size={13} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm font-medium text-slate-500">Pending delivery</p>
                        )}
                      </div>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                          <IndianRupee size={13} /> Amount
                        </p>
                        <p className="mt-2 text-sm font-bold text-slate-900 tabular-nums">
                          {money(displayAmount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      {!invoice ? (
                        <p className="flex items-center gap-2 text-sm font-medium text-slate-500">
                          <Clock3 size={16} />
                          {status === "COMPLETED"
                            ? "Your invoice is being issued by the organization and will be available for payment shortly."
                            : "Invoice and online payment will become available once the shipment is completed."}
                        </p>
                      ) : isPaid ? (
                        <p className="flex items-center gap-2 text-sm font-bold text-emerald-700 tabular-nums">
                          <CheckCircle2 size={17} /> Payment completed · {money(invoice.paid_amount)} paid
                        </p>
                      ) : (
                        <>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Outstanding balance
                            </p>
                            <p className="mt-0.5 text-lg font-black text-orange-600 tabular-nums">
                              {money(balance)}
                            </p>
                            {invoice.due_date && (
                              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                Due {formatDate(invoice.due_date)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => startPayment(invoice)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600 cursor-pointer"
                          >
                            <WalletCards size={17} /> Pay Now
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
        {paymentModal}
      </div>
    </React.Fragment>
  );
}
