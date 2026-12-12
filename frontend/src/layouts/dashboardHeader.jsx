import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  Building,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Command,
  CornerDownLeft,
  CreditCard,
  FileBarChart,
  Globe,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  Truck,
  User,
  UserCog,
  Users,
  X,
} from "lucide-react";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/api.js/notificationService.js";
import { getShipments } from "../services/api.js/shipmentService.js";
import { getLiveTracking } from "../services/api.js/liveTrackingService.js";
import { getAllCustomers } from "../services/api.js/customerService.js";
import { getInvoices } from "../services/api.js/invoiceService.js";
import { getPaymentInvoices } from "../services/api.js/paymentService.js";

/**
 * Difmo Logistics — Dashboard Header
 * Route-aware page title, Cmd/Ctrl+K Quick Search & Command Palette, notifications, and profile menu.
 */

const ROUTE_TITLES = {
  "/dashboard": "Executive Dashboard",
  "/dashboard/customers": "Customers",
  "/dashboard/shipments/add": "Create Shipment",
  "/dashboard/transport-near-me": "Transport Near Me",
  "/dashboard/admin-shipments": "All Shipments",
  "/dashboard/create-shipment": "Create Shipment",
  "/dashboard/organization/shipments/all": "All Shipments",
  "/dashboard/organization/shipments/pending": "Pending Shipments",
  "/dashboard/organization/shipments/unassigned": "Unassigned Shipments",
  "/dashboard/organization/shipments/assigned": "Assigned Shipments",
  "/dashboard/organization/shipments/in-transit": "In-Transit Shipments",
  "/dashboard/organization/shipments/out-for-delivery": "Out for Delivery",
  "/dashboard/organization/shipments/delivered": "Delivered Shipments",
  "/dashboard/organization/shipments/completed": "Completed Shipments",
  "/dashboard/tracking": "Shipment Tracking",
  "/dashboard/fleet": "Fleet Management",
  "/dashboard/fleet/vehicles": "Fleet Vehicles",
  "/dashboard/fleet/drivers": "Fleet Drivers",
  "/dashboard/fleet/trips": "Fleet Trips",
  "/dashboard/fleet/fuel": "Fuel Logs",
  "/dashboard/fleet/maintenance": "Fleet Maintenance",
  "/dashboard/fleet/documents": "Fleet Documents",
  "/dashboard/profile": "My Profile",
  "/dashboard/password": "Change Password",
  "/dashboard/organizations": "Organizations",
  "/dashboard/organization-admins": "Organization Admins",
  "/dashboard/global-operations": "Global Operations",
  "/dashboard/global-fleet": "Global Fleet",
  "/dashboard/billing": "Billing & Subscriptions",
  "/dashboard/subscriptions": "Subscriptions",
  "/dashboard/reports": "Reports & Analytics",
  "/dashboard/activity-logs": "Activity Logs",
  "/dashboard/settings": "Settings",
  "/dashboard/pod": "Proof of Delivery",
  "/dashboard/notifications": "Notifications",
  "/dashboard/operations/assignments": "Fleet Assignments",
  "/dashboard/operations/active-trips": "Active Trips",
  "/dashboard/operations/live-tracking": "Live Tracking",
  "/dashboard/billing/invoices": "Invoices & Billing",
  "/dashboard/billing/payments": "Payments",
};

const getRouteTitle = (pathname = "") => {
  const clean = pathname.replace(/\/+$/, "") || "/dashboard";
  if (ROUTE_TITLES[clean]) return ROUTE_TITLES[clean];
  const segments = clean.split("/").filter(Boolean);
  const last = segments[segments.length - 1];
  if (!last || last === "dashboard") return "Executive Dashboard";
  return last
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length > 1
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

const getNavPagesForRole = (role) => {
  const common = [
    { label: "Executive Dashboard", href: "/dashboard", icon: LayoutDashboard, keywords: "home overview stats kpi" },
    { label: "Notifications", href: "/dashboard/notifications", icon: Bell, keywords: "alerts updates" },
    { label: "Change Password", href: "/dashboard/password", icon: Lock, keywords: "security credentials" },
  ];

  if (role === "customer") {
    return [
      ...common,
      { label: "Transport Near Me", href: "/dashboard/transport-near-me", icon: MapPin, keywords: "nearby carriers map" },
      { label: "Create Shipment", href: "/dashboard/shipments/add", icon: Package, keywords: "book order parcel" },
      { label: "Shipment Tracking", href: "/dashboard/tracking", icon: Truck, keywords: "awb track pay invoice" },
      { label: "Proof of Delivery", href: "/dashboard/pod", icon: ClipboardCheck, keywords: "pod receipt delivery" },
      { label: "Invoices & Billing", href: "/dashboard/billing/invoices", icon: Receipt, keywords: "bill payment" },
      { label: "Payments", href: "/dashboard/billing/payments", icon: CreditCard, keywords: "pay transactions" },
      { label: "My Profile", href: "/dashboard/profile", icon: User, keywords: "account company details" },
    ];
  }

  if (role === "driver") {
    return [
      ...common,
      { label: "My Assignments", href: "/dashboard/operations/assignments", icon: ClipboardCheck, keywords: "jobs accept reject" },
      { label: "Live Tracking", href: "/dashboard/operations/live-tracking", icon: MapPin, keywords: "gps trip route" },
      { label: "Proof of Delivery", href: "/dashboard/pod", icon: ClipboardCheck, keywords: "pod upload close delivery" },
    ];
  }

  if (role === "super_admin") {
    return [
      ...common,
      { label: "Organizations", href: "/dashboard/organizations", icon: Building, keywords: "tenants companies" },
      { label: "Organization Admins", href: "/dashboard/organization-admins", icon: UserCog, keywords: "users admins" },
      { label: "Global Operations", href: "/dashboard/global-operations", icon: Globe, keywords: "shipments all tenants" },
      { label: "Global Fleet", href: "/dashboard/global-fleet", icon: Truck, keywords: "vehicles drivers" },
      { label: "Customers", href: "/dashboard/customers", icon: Users, keywords: "clients" },
      { label: "Billing & Subscriptions", href: "/dashboard/billing", icon: CreditCard, keywords: "plans revenue" },
      { label: "Invoices & Billing", href: "/dashboard/billing/invoices", icon: Receipt, keywords: "invoices" },
      { label: "Reports & Analytics", href: "/dashboard/reports", icon: FileBarChart, keywords: "exports analytics" },
      { label: "Activity Logs", href: "/dashboard/activity-logs", icon: Activity, keywords: "audit trail" },
    ];
  }

  return [
    ...common,
    { label: "All Shipments", href: "/dashboard/organization/shipments/all", icon: Package, keywords: "orders awb lr" },
    { label: "Pending Shipments", href: "/dashboard/organization/shipments/pending", icon: Package, keywords: "approve pending" },
    { label: "Unassigned Shipments", href: "/dashboard/organization/shipments/unassigned", icon: Package, keywords: "ready assign" },
    { label: "Fleet Management", href: "/dashboard/fleet", icon: Truck, keywords: "fleet overview" },
    { label: "Fleet Vehicles", href: "/dashboard/fleet/vehicles", icon: Truck, keywords: "trucks" },
    { label: "Fleet Drivers", href: "/dashboard/fleet/drivers", icon: Users, keywords: "drivers license" },
    { label: "Fleet Assignments", href: "/dashboard/operations/assignments", icon: ClipboardCheck, keywords: "dispatch assign trip" },
    { label: "Active Trips", href: "/dashboard/operations/active-trips", icon: Truck, keywords: "trips transit" },
    { label: "Live Tracking", href: "/dashboard/operations/live-tracking", icon: MapPin, keywords: "gps map live" },
    { label: "Proof of Delivery", href: "/dashboard/pod", icon: ClipboardCheck, keywords: "pod deliveries" },
    { label: "Customers", href: "/dashboard/customers", icon: Users, keywords: "clients directory" },
    { label: "Invoices & Billing", href: "/dashboard/billing/invoices", icon: Receipt, keywords: "invoices" },
    { label: "Payments", href: "/dashboard/billing/payments", icon: CreditCard, keywords: "collections" },
    { label: "Reports & Analytics", href: "/dashboard/reports", icon: FileBarChart, keywords: "analytics" },
    { label: "Settings", href: "/dashboard/settings", icon: Settings, keywords: "branding logo theme localization" },
  ];
};

const formatINRCompact = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

/* eslint-disable react/prop-types */
export default function DashboardHeader({
  isSidebarCollapsed,
  isMobileOpen = false,
  onMenuToggle,
  user,
  onLogout,
  onNavigate,
}) {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState({ shipments: [], customers: [], invoices: [] });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const searchDialogRef = useRef(null);
  const paletteInputRef = useRef(null);
  const headerSearchRef = useRef(null);

  const displayName = user?.name || "Guest User";
  const displayEmail = user?.email || "—";
  const initials = getInitials(user?.name);
  const normalizedRole = String(user?.role || "").trim().toLowerCase().replace(/[-\s]+/g, "_");
  const pageTitle = getRouteTitle(location.pathname);

  const navPages = useMemo(() => getNavPagesForRole(normalizedRole), [normalizedRole]);
  const isMac = useMemo(
    () => typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/i.test(navigator.platform || ""),
    [],
  );
  const searchCopy = useMemo(() => {
    if (normalizedRole === "driver") {
      return {
        headerPlaceholder: "Search pages, deliveries...",
        headerAriaLabel: "Search navigation pages or deliveries",
        palettePlaceholder: "Jump to page, delivery, or tracking number...",
        emptyHint: "Try a page name, shipment number, or delivery route.",
        footerHint: "Type at least 2 characters to search live deliveries",
      };
    }
    if (normalizedRole === "customer") {
      return {
        headerPlaceholder: "Search pages, shipments, invoices...",
        headerAriaLabel: "Search navigation, shipments, or invoices",
        palettePlaceholder: "Jump to page, AWB / shipment number, or invoice...",
        emptyHint: "Try a page name, shipment number, tracking ID, or invoice number.",
        footerHint: "Type at least 2 characters to search live shipments & invoices",
      };
    }
    return {
      headerPlaceholder: "Search pages, shipments, customers...",
      headerAriaLabel: "Search navigation, shipments, customers, or invoices",
      palettePlaceholder: "Jump to page, AWB / shipment number, customer, or invoice...",
      emptyHint: "Try a page name, shipment number, tracking ID, customer name, or invoice number.",
      footerHint: "Type at least 2 characters to search live shipments, customers & invoices",
    };
  }, [normalizedRole]);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.removeItem("theme");
  }, []);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    const mainEl = document.querySelector(".dashboard-main");
    const onScroll = () => {
      const scrollTop = mainEl ? mainEl.scrollTop : window.scrollY;
      setScrolled(scrollTop > 8);
    };
    onScroll();
    mainEl?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mainEl?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Poll notifications
  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const result = await getNotifications();
        if (active) setNotifications(result.data || []);
      } catch {
        if (active) setNotifications([]);
      }
    };
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Update clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, "0");
      const minutes = now.getMinutes().toString().padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsNotificationsOpen(false);
        setIsUserMenuOpen(false);
        setIsSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sync native <dialog> open/close state
  useEffect(() => {
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    if (isSearchOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => paletteInputRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isSearchOpen]);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = searchDialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return undefined;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  // Live query across shipments/tracking, customers, and invoices when palette is open
  useEffect(() => {
    if (!isSearchOpen) return undefined;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults({ shipments: [], customers: [], invoices: [] });
      setSearchLoading(false);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      const lower = q.toLowerCase();
      try {
        const isAdminRole = ["super_admin", "organization_admin", "admin"].includes(normalizedRole);
        const shipmentsPromise =
          normalizedRole === "driver"
            ? getLiveTracking().then((res) =>
                (res?.data || []).filter((item) =>
                  [item.shipment_number, item.tracking_number, item.origin, item.destination]
                    .filter(Boolean)
                    .some((v) => String(v).toLowerCase().includes(lower)),
                ),
              )
            : getShipments({ search: q, limit: 5 }).then((res) => res?.shipments || res?.data || []);

        const customersPromise = isAdminRole
          ? getAllCustomers({ search: q, limit: 5 }).then((res) => res?.data || [])
          : Promise.resolve([]);

        const invoicesPromise =
          normalizedRole === "driver"
            ? Promise.resolve([])
            : (normalizedRole === "customer" ? getPaymentInvoices() : getInvoices()).then((res) =>
                (res?.data || [])
                  .filter((inv) =>
                    [inv.invoice_number, inv.shipment_number, inv.customer_name, inv.status]
                      .filter(Boolean)
                      .some((v) => String(v).toLowerCase().includes(lower)),
                  )
                  .slice(0, 5),
              );

        const [shipmentsRes, customersRes, invoicesRes] = await Promise.allSettled([
          shipmentsPromise,
          customersPromise,
          invoicesPromise,
        ]);

        if (!active) return;
        setSearchResults({
          shipments: shipmentsRes.status === "fulfilled" ? (shipmentsRes.value || []).slice(0, 5) : [],
          customers: customersRes.status === "fulfilled" ? (customersRes.value || []).slice(0, 5) : [],
          invoices: invoicesRes.status === "fulfilled" ? (invoicesRes.value || []).slice(0, 5) : [],
        });
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isSearchOpen, searchQuery, normalizedRole]);

  const filteredNav = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navPages.slice(0, 6);
    return navPages.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q),
    );
  }, [navPages, searchQuery]);

  const shipmentHrefFor = useCallback(
    (shipment) => {
      const term = encodeURIComponent(shipment.shipment_number || shipment.tracking_number || "");
      if (normalizedRole === "customer") return `/dashboard/tracking?search=${term}`;
      if (normalizedRole === "driver") return "/dashboard/operations/live-tracking";
      if (normalizedRole === "organization_admin") return `/dashboard/organization/shipments/all?search=${term}`;
      if (normalizedRole === "super_admin") return "/dashboard/global-operations";
      return "/dashboard/admin-shipments";
    },
    [normalizedRole],
  );

  const flatActions = useMemo(() => {
    const items = [];
    filteredNav.forEach((page) => {
      items.push({
        id: `nav-${page.href}`,
        group: "Pages",
        title: page.label,
        subtitle: page.href.replace("/dashboard", "") || "/",
        href: page.href,
        icon: page.icon,
      });
    });
    searchResults.shipments.forEach((s) => {
      const id = s.id || s.shipment_id;
      items.push({
        id: `shp-${id}`,
        group: "Shipments & Tracking",
        title: s.shipment_number || s.tracking_number || `Shipment #${id}`,
        subtitle: `${s.origin || "Origin"} → ${s.destination || "Destination"} · ${String(s.current_status || "PENDING").replaceAll("_", " ")}`,
        href: shipmentHrefFor(s),
        icon: Truck,
      });
    });
    searchResults.customers.forEach((c) => {
      const term = encodeURIComponent(c.customer_code || c.name || "");
      items.push({
        id: `cust-${c.id}`,
        group: "Customers",
        title: c.name || c.company_name || c.customer_code,
        subtitle: `${c.company_name || "Customer"} · ${c.customer_code || c.email || ""}`,
        href: `/dashboard/customers?search=${term}`,
        icon: Users,
      });
    });
    searchResults.invoices.forEach((inv) => {
      items.push({
        id: `inv-${inv.invoice_id || inv.id}`,
        group: "Invoices",
        title: inv.invoice_number || `Invoice #${inv.invoice_id || inv.id}`,
        subtitle: `${inv.shipment_number ? `Shipment ${inv.shipment_number} · ` : ""}${formatINRCompact(inv.total_amount)} · ${inv.status || ""}`,
        href: "/dashboard/billing/invoices",
        icon: Receipt,
      });
    });
    return items;
  }, [filteredNav, searchResults, shipmentHrefFor]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery, flatActions.length]);

  const openSearchPalette = (initialText = "") => {
    setIsNotificationsOpen(false);
    setIsUserMenuOpen(false);
    if (initialText) setSearchQuery(initialText);
    setIsSearchOpen(true);
  };

  const closeSearchPalette = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const selectPaletteItem = (item) => {
    if (!item?.href) return;
    closeSearchPalette();
    onNavigate?.(item.href);
  };

  const handlePaletteKeyDown = (event) => {
    if (!flatActions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((idx) => (idx + 1) % flatActions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((idx) => (idx - 1 + flatActions.length) % flatActions.length);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const target = flatActions[activeIndex];
      if (target) selectPaletteItem(target);
    }
  };

  // Close popovers on outside click / Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (isNotificationsOpen) {
        const notifBtn = document.getElementById("notifications-btn");
        const notifDropdown = document.getElementById("notifications-dropdown");
        if (notifBtn && !notifBtn.contains(e.target) && notifDropdown && !notifDropdown.contains(e.target)) {
          setIsNotificationsOpen(false);
        }
      }
      if (isUserMenuOpen) {
        const userBtn = document.getElementById("user-menu-btn");
        const userDropdown = document.getElementById("user-menu-dropdown");
        if (userBtn && !userBtn.contains(e.target) && userDropdown && !userDropdown.contains(e.target)) {
          setIsUserMenuOpen(false);
        }
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setIsNotificationsOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isNotificationsOpen, isUserMenuOpen]);

  const handleLogout = async () => {
    if (!onLogout) {
      setIsUserMenuOpen(false);
      return;
    }
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
      setIsUserMenuOpen(false);
    }
  };

  const userMenuItems = [
    { icon: LayoutDashboard, label: "Dashboard", to: "/dashboard" },
    ...(normalizedRole === "customer" ? [{ icon: User, label: "My Profile", to: "/dashboard/profile" }] : []),
    ...(normalizedRole === "organization_admin" ? [{ icon: Settings, label: "Organization Settings", to: "/dashboard/settings" }] : []),
    { icon: Lock, label: "Change Password", to: "/dashboard/password" },
    { icon: Bell, label: "Notifications", to: "/dashboard/notifications" },
  ];

  const unreadNotifications = notifications.filter((notification) => !notification.is_read).length;

  const readAllNotifications = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((items) => items.map((item) => ({ ...item, is_read: true })));
    } catch {
      // The full notifications page surfaces errors if needed.
    }
  };

  const handleNotificationClick = async (notif) => {
    setIsNotificationsOpen(false);
    if (!notif.is_read && notif.id) {
      setNotifications((items) =>
        items.map((item) => (item.id === notif.id ? { ...item, is_read: true } : item)),
      );
      markNotificationRead(notif.id).catch(() => {});
    }
    onNavigate?.(notif.link || "/dashboard/notifications");
  };

  const groupedOrder = ["Pages", "Shipments & Tracking", "Customers", "Invoices"];

  return (
    <>
      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .dropdown-animate {
          animation: slide-down 0.16s ease-out forwards;
        }
      `}</style>

      <header
        className={`dashboard-header sticky top-0 z-30 w-full transition-colors duration-200 ${
          scrolled
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200"
            : "bg-white border-b border-slate-200/90"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left section - Unified sidebar toggle + Route-aware Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              id="sidebar-menu-toggle"
              type="button"
              onClick={onMenuToggle}
              aria-controls="sidebar"
              aria-label={
                isMobileOpen
                  ? "Close navigation menu"
                  : isSidebarCollapsed
                    ? "Expand sidebar"
                    : "Toggle navigation menu"
              }
              className="inline-flex items-center justify-center p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            >
              <Menu size={20} className="lg:hidden" />
              <span className="hidden lg:inline-flex">
                {isSidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
              </span>
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-[#1B2A5B]">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* Center - Search trigger */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                ref={headerSearchRef}
                type="text"
                readOnly
                value=""
                aria-label={searchCopy.headerAriaLabel}
                aria-keyshortcuts="Meta+k Control+k"
                onClick={() => openSearchPalette()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openSearchPalette();
                  } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    e.preventDefault();
                    openSearchPalette(e.key);
                  }
                }}
                placeholder={searchCopy.headerPlaceholder}
                className={`w-full cursor-pointer pl-9 ${isMac ? "pr-16" : "pr-20"} py-2 rounded-xl border border-slate-200 bg-slate-50/80 text-sm text-slate-700 placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:outline-none focus:border-[#F7941D] transition-colors`}
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-0.5 text-[11px] font-medium text-slate-400">
                <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-white">
                  {isMac ? "⌘" : "Ctrl"}
                </span>
                <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-white">K</span>
              </kbd>
            </div>
          </div>

          {/* Right section - Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Mobile Search trigger */}
            <button
              type="button"
              onClick={() => openSearchPalette()}
              aria-label="Quick search"
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Search size={18} />
            </button>

            {/* Time */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/80 bg-slate-50 text-xs font-medium text-slate-600 tabular-nums">
              <Clock size={14} className="text-slate-400" />
              <span>{currentTime}</span>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                id="notifications-btn"
                type="button"
                aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
                aria-expanded={isNotificationsOpen}
                aria-haspopup="true"
                onClick={() => {
                  setIsUserMenuOpen(false);
                  setIsNotificationsOpen((open) => !open);
                }}
                className="relative p-2 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Bell size={18} className="text-slate-600" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </button>

              {/* Notifications dropdown */}
              {isNotificationsOpen && (
                <div
                  id="notifications-dropdown"
                  className="dropdown-animate ui-popover fixed inset-x-3 top-[76px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white rounded-xl border border-slate-200 overflow-hidden z-50"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-800">Notifications</h3>
                      {unreadNotifications > 0 && (
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-600 tabular-nums">
                          {unreadNotifications} unread
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!unreadNotifications}
                      onClick={readAllNotifications}
                      className="text-xs font-medium text-[#F7941D] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.slice(0, 5).map((notif) => (
                      <button
                        type="button"
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                          !notif.is_read ? "bg-orange-50/40" : ""
                        }`}
                      >
                        <div className={`rounded-lg p-2 shrink-0 ${!notif.is_read ? "bg-orange-100 text-orange-600" : "bg-slate-100 text-slate-500"}`}>
                          <Bell size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className={`text-sm truncate ${!notif.is_read ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}>
                              {notif.title}
                            </p>
                            {!notif.is_read && <span className="h-2 w-2 rounded-full bg-orange-500 shrink-0" />}
                          </div>
                          <p className="truncate text-xs text-slate-500 mt-0.5">{notif.message}</p>
                          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                            {notif.created_at ? new Date(notif.created_at).toLocaleString("en-IN") : ""}
                          </p>
                        </div>
                      </button>
                    ))}
                    {!notifications.length && (
                      <div className="px-4 py-8 text-center text-sm text-slate-400">
                        You&apos;re all caught up
                      </div>
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotificationsOpen(false);
                        onNavigate?.("/dashboard/notifications");
                      }}
                      className="text-xs font-semibold text-[#F7941D] hover:underline cursor-pointer"
                    >
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User menu */}
            <div className="relative">
              <button
                id="user-menu-btn"
                type="button"
                onClick={() => {
                  setIsNotificationsOpen(false);
                  setIsUserMenuOpen((open) => !open);
                }}
                aria-label={`Open profile menu for ${displayName}`}
                aria-expanded={isUserMenuOpen}
                aria-haspopup="true"
                className="profile-menu-button flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                {user?.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    onError={() => setAvatarFailed(true)}
                    className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                  />
                ) : (
                  <div className="profile-avatar flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B2A5B] text-xs font-bold text-white">
                    {initials}
                  </div>
                )}
                <div className="hidden text-left xl:block pr-1">
                  <p className="max-w-[120px] truncate text-xs font-semibold text-slate-800">{displayName}</p>
                  <p className="max-w-[120px] truncate text-[11px] text-slate-400 capitalize">
                    {normalizedRole.replace(/_/g, " ")}
                  </p>
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {/* User Dropdown */}
              {isUserMenuOpen && (
                <div
                  id="user-menu-dropdown"
                  className="dropdown-animate ui-popover absolute right-0 top-full mt-2 w-60 bg-white rounded-xl border border-slate-200 overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                    <p className="text-sm font-semibold text-slate-800 truncate">{displayName}</p>
                    <p className="text-xs text-slate-500 truncate">{displayEmail}</p>
                  </div>
                  <div className="py-1">
                    {userMenuItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          type="button"
                          key={item.label}
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onNavigate?.(item.to);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <Icon size={15} className="text-slate-400" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="border-t border-slate-100 py-1">
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <LogOut size={15} />
                      <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Command Palette Modal (<dialog> per Modern Web Guidance) */}
      <dialog
        ref={searchDialogRef}
        {...{ closedby: "any" }}
        aria-labelledby="command-palette-title"
        onClose={closeSearchPalette}
        className="ui-modal m-auto mt-[10vh] w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 backdrop:bg-slate-950/50"
      >
        <h1 id="command-palette-title" className="sr-only">
          Quick Search and Command Palette
        </h1>

        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            ref={paletteInputRef}
            type="search"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handlePaletteKeyDown}
            placeholder={searchCopy.palettePlaceholder}
            aria-label={searchCopy.headerAriaLabel}
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {searchLoading && <Loader2 size={16} className="animate-spin text-orange-500 shrink-0" />}
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                paletteInputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={closeSearchPalette}
            aria-label="Close command palette"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {flatActions.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <Command size={24} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                {searchLoading ? "Searching records..." : "No matching results"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {searchCopy.emptyHint}
              </p>
            </div>
          ) : (
            groupedOrder.map((group) => {
              const groupItems = flatActions.filter((item) => item.group === group);
              if (!groupItems.length) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group}
                  </p>
                  <div className="space-y-0.5">
                    {groupItems.map((item) => {
                      const idx = flatActions.findIndex((f) => f.id === item.id);
                      const isActive = idx === activeIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectPaletteItem(item)}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                            isActive ? "bg-orange-50 text-slate-900" : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                              isActive
                                ? "border-orange-200 bg-white text-orange-600"
                                : "border-slate-200 bg-slate-50 text-slate-500"
                            }`}
                          >
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {item.title}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {item.subtitle}
                            </span>
                          </span>
                          <ArrowRight
                            size={14}
                            className={`shrink-0 ${isActive ? "text-orange-500" : "text-slate-300"}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">↑↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="inline-flex items-center rounded border border-slate-200 bg-white px-1 py-0.5">
                <CornerDownLeft size={10} />
              </kbd>
              Open
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>
              Close
            </span>
          </div>
          <span className="hidden sm:inline">{searchCopy.footerHint}</span>
        </div>
      </dialog>
    </>
  );
}
