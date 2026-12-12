import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileBarChart,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  MapPin,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  Truck,
  User,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { getContrastColor } from "../utils/branding.js";

/**
 * Difmo Logistics — Sidebar Navigation
 * Collapsible, role-aware sidebar with accessible navigation groups and responsive drawer.
 */

const adminSidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Package, label: "Shipments", href: "/dashboard/admin-shipments" },
  { icon: Truck, label: "Fleet", href: "/dashboard/fleet" },
  { icon: MapPin, label: "Tracking", href: "/dashboard/tracking" },
  { icon: Users, label: "Clients", href: "/dashboard/customers" },
  { icon: ClipboardCheck, label: "POD / Deliveries", href: "/dashboard/pod" },
  { icon: Receipt, label: "Billing", href: "/dashboard/billing/invoices" },
  { icon: FileBarChart, label: "Reports", href: "/dashboard/reports" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

const customerSidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: MapPin, label: "Transport Near Me", href: "/dashboard/transport-near-me" },
  { icon: Package, label: "Create Shipment", href: "/dashboard/shipments/add" },
  { icon: Truck, label: "Tracking", href: "/dashboard/tracking" },
  { icon: ClipboardCheck, label: "POD / Deliveries", href: "/dashboard/pod" },
  { icon: Receipt, label: "Invoices", href: "/dashboard/billing/invoices" },
  { icon: CreditCard, label: "Payments", href: "/dashboard/billing/payments" },
  { icon: User, label: "My Profile", href: "/dashboard/profile" },
  { icon: Lock, label: "Change Password", href: "/dashboard/password" },
];

const driverSidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: ClipboardCheck, label: "My Assignments", href: "/dashboard/operations/assignments" },
  { icon: MapPin, label: "My Live Deliveries", href: "/dashboard/operations/live-tracking" },
  { icon: ClipboardCheck, label: "POD / Delivery Closure", href: "/dashboard/pod" },
  { icon: Lock, label: "Change Password", href: "/dashboard/password" },
];

const superAdminSidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Building, label: "Organizations", href: "/dashboard/organizations" },
  { icon: UserCog, label: "Organization Admins", href: "/dashboard/organization-admins" },
  { icon: Globe, label: "Global Operations", href: "/dashboard/global-operations" },
  { icon: Truck, label: "Global Fleet", href: "/dashboard/global-fleet" },
  { icon: Users, label: "Customers", href: "/dashboard/customers" },
  { icon: CreditCard, label: "Billing & Subscriptions", href: "/dashboard/billing" },
  { icon: FileBarChart, label: "Reports", href: "/dashboard/reports" },
  { icon: Activity, label: "Activity Logs", href: "/dashboard/activity-logs" },
];

const orgAdminSidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Users, label: "Customers", href: "/dashboard/customers" },
  { icon: Truck, label: "Fleet Management", href: "/dashboard/fleet" },
  { icon: Package, label: "Shipments", href: "/dashboard/organization/shipments/all" },
  { icon: Activity, label: "Operations", href: "/dashboard/operations/assignments" },
  { icon: ClipboardCheck, label: "POD / Deliveries", href: "/dashboard/pod" },
  { icon: Receipt, label: "Billing", href: "/dashboard/billing/invoices" },
  { icon: FileBarChart, label: "Reports", href: "/dashboard/reports" },
  { icon: Bell, label: "Notifications", href: "/dashboard/notifications" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

const normalizeRole = (role = "") => String(role).trim().toLowerCase().replace(/[-\s]+/g, "_");

const getSidebarItems = (role) => {
  const normRole = normalizeRole(role);
  if (normRole === "customer") return customerSidebarItems;
  if (normRole === "super_admin") return superAdminSidebarItems;
  if (normRole === "organization_admin") return orgAdminSidebarItems;
  if (normRole === "driver") return driverSidebarItems;
  return adminSidebarItems;
};

/* eslint-disable react/prop-types */
export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen: controlledMobileOpen,
  setIsMobileOpen: setControlledMobileOpen,
  branding,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = controlledMobileOpen !== undefined ? controlledMobileOpen : internalMobileOpen;
  const setIsMobileOpen = setControlledMobileOpen || setInternalMobileOpen;
  const collapsed = Boolean(isCollapsed) && !isMobileOpen;
  const isDarkSidebar = getContrastColor(branding?.sidebar_color || "#FFFFFF") === "#FFFFFF";

  const [shipmentMenuOpen, setShipmentMenuOpen] = useState(false);
  const [fleetMenuOpen, setFleetMenuOpen] = useState(false);
  const [operationsMenuOpen, setOperationsMenuOpen] = useState(false);
  const [billingMenuOpen, setBillingMenuOpen] = useState(false);

  const user = React.useMemo(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  }, []);

  const menuItems = getSidebarItems(user?.role);
  const normalizedRole = normalizeRole(user?.role);
  const isAdmin = normalizedRole === "admin" || normalizedRole === "super_admin" || normalizedRole === "organization_admin";
  const isOrgAdmin = normalizedRole === "organization_admin";

  const isShipmentRoute =
    location.pathname.startsWith("/dashboard/organization/shipments") ||
    location.pathname.startsWith("/dashboard/shipments") ||
    location.pathname.startsWith("/dashboard/admin-shipments") ||
    location.pathname.startsWith("/dashboard/create-shipment");
  const isFleetRoute =
    location.pathname.startsWith("/dashboard/fleet") ||
    location.pathname.startsWith("/dashboard/vehicles") ||
    location.pathname.startsWith("/dashboard/drivers");
  const isOperationsRoute = location.pathname.startsWith("/dashboard/operations/");
  const isBillingRoute = location.pathname.startsWith("/dashboard/billing/");

  useEffect(() => {
    setShipmentMenuOpen(isShipmentRoute);
  }, [isShipmentRoute]);

  useEffect(() => {
    setFleetMenuOpen(isFleetRoute);
  }, [isFleetRoute]);

  useEffect(() => {
    setOperationsMenuOpen(isOperationsRoute);
  }, [isOperationsRoute]);

  useEffect(() => {
    setBillingMenuOpen(isBillingRoute);
  }, [isBillingRoute]);

  // Close mobile drawer when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (window.innerWidth < 1024 && isMobileOpen) {
        const sidebar = document.getElementById("sidebar");
        const toggleBtn = document.getElementById("mobile-sidebar-toggle");
        if (sidebar && !sidebar.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
          setIsMobileOpen(false);
        }
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isMobileOpen, setIsMobileOpen]);

  // Close mobile drawer when resizing to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [setIsMobileOpen]);

  const navigateAndCloseMobile = (href) => {
    if (href && href.startsWith("/")) {
      navigate(href);
    }
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  };

  const renderExpandableGroup = ({
    item,
    isOpen,
    setIsOpen,
    isGroupActive,
    subItems,
  }) => {
    const Icon = item.icon;
    return (
      <li key={item.label}>
        <button
          type="button"
          aria-label={collapsed ? item.label : undefined}
          aria-expanded={collapsed ? false : isOpen}
          onClick={() => {
            if (collapsed) {
              setIsCollapsed?.(false);
              setIsOpen(true);
              return;
            }
            setIsOpen((open) => !open);
          }}
          className={`
            sidebar-item flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-left cursor-pointer
            ${collapsed ? "justify-center" : ""}
            ${isGroupActive ? "sidebar-item-active" : "hover:bg-slate-100/70"}
            group relative
          `}
        >
          <Icon
            className={`sidebar-icon h-5 w-5 shrink-0 transition-colors ${
              isGroupActive ? "text-[#F7941D]" : "text-slate-500 group-hover:text-slate-900"
            }`}
          />
          {!collapsed && (
            <span
              className={`sidebar-label text-sm transition-colors ${
                isGroupActive ? "text-slate-900 font-semibold" : "text-slate-700 group-hover:text-slate-900"
              }`}
            >
              {item.label}
            </span>
          )}
          {!collapsed && (
            <span className="sidebar-toggle ml-auto text-xs font-semibold text-slate-400" aria-hidden="true">
              {isOpen ? "−" : "+"}
            </span>
          )}
          {collapsed && (
            <div
              role="tooltip"
              className="pointer-events-none absolute left-full ml-2.5 rounded-md border border-white/10 bg-[#0F1A3A] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 z-50"
            >
              {item.label}
            </div>
          )}
        </button>

        {!collapsed && isOpen && (
          <div className="sidebar-submenu ml-6 mt-1.5 space-y-1 border-l border-slate-200/80 pl-3">
            {subItems.map((subItem) => {
              const SubIcon = subItem.icon;
              const isSubActive = location.pathname === subItem.href;
              return (
                <button
                  key={subItem.href}
                  type="button"
                  aria-current={isSubActive ? "page" : undefined}
                  onClick={() => navigateAndCloseMobile(subItem.href)}
                  className={`sidebar-subitem ${
                    isSubActive ? "sidebar-subitem-active" : ""
                  } flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-sm transition-colors text-left cursor-pointer ${
                    isSubActive
                      ? "bg-orange-50/70 text-slate-900 font-semibold border-l-2 border-[#F7941D]"
                      : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                  }`}
                >
                  <SubIcon
                    className={`sidebar-subitem-icon h-4 w-4 shrink-0 ${
                      isSubActive ? "text-[#F7941D]" : "text-slate-400"
                    }`}
                  />
                  <span className="sidebar-label truncate">{subItem.label}</span>
                  {isSubActive && (
                    <span className="sidebar-active-dot ml-auto h-1.5 w-1.5 rounded-full bg-[#F7941D] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      <style>{`
        @keyframes slide-in {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .sidebar-enter {
          animation: slide-in 0.25s ease-out forwards;
        }
        .sidebar-overlay {
          animation: fade-in 0.2s ease-out forwards;
        }
        .sidebar-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .sidebar-scroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
        .sidebar-item {
          transition: background-color 0.18s ease, color 0.18s ease;
        }
        .sidebar-item-active {
          background: linear-gradient(135deg, rgba(247, 148, 29, 0.12), rgba(27, 42, 91, 0.06));
          border-right: 3px solid #F7941D;
        }
        .sidebar-item-active .sidebar-icon {
          color: #F7941D;
        }
        .sidebar-item-active .sidebar-label {
          color: #1B2A5B;
          font-weight: 600;
        }
      `}</style>

      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="sidebar-overlay lg:hidden fixed inset-0 bg-slate-950/45 z-40"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile toggle button — shown only when drawer is closed */}
      {!isMobileOpen && (
        <button
          id="mobile-sidebar-toggle"
          type="button"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={false}
          aria-controls="sidebar"
          className="lg:hidden fixed top-4 left-4 z-50 inline-flex items-center justify-center p-2.5 rounded-lg bg-[#1B2A5B] text-white hover:bg-[#1B2A5B]/90 transition-all cursor-pointer"
        >
          <Menu size={20} />
        </button>
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        data-sidebar-theme={isDarkSidebar ? "dark" : "light"}
        style={{ width: collapsed ? 72 : 260 }}
        className={`fixed top-0 left-0 z-40 h-screen flex flex-col bg-white text-slate-900 border-r border-slate-200 transition-all duration-300 ${
          collapsed ? "overflow-hidden lg:overflow-visible" : "overflow-hidden"
        } ${
          isMobileOpen ? "translate-x-0 sidebar-enter" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div
          style={{ height: 72 }}
          className={`flex items-center px-4 border-b border-slate-200 ${collapsed ? "justify-center" : "justify-between gap-2"}`}
        >
          {!collapsed ? (
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={branding?.logo || "/logo.png"}
                alt={`${branding?.name || "Difmo Logistics"} logo`}
                onError={(event) => {
                  event.currentTarget.src = "/logo.png";
                }}
                className="h-12 w-auto max-w-[165px] object-contain object-left"
              />
            </div>
          ) : (
            <img
              src={branding?.logo || "/logo.png"}
              alt={`${branding?.name || "Difmo Logistics"} logo`}
              onError={(event) => {
                event.currentTarget.src = "/logo.png";
              }}
              className="h-10 w-10 object-contain"
            />
          )}
          {isMobileOpen && (
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              aria-label="Close navigation menu"
              className="sidebar-close-btn lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav
          aria-label="Primary"
          className={`sidebar-scroll min-h-0 flex-1 overscroll-contain py-4 px-3 ${
            collapsed ? "overflow-y-auto lg:overflow-visible" : "overflow-y-auto"
          }`}
        >
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.href ||
                (item.href !== "/dashboard" && location.pathname.startsWith(item.href));

              if ((isAdmin || isOrgAdmin) && item.label === "Shipments") {
                const shipmentSubItems = isOrgAdmin
                  ? [
                      { href: "/dashboard/organization/shipments/all", icon: FileText, label: "All Shipments" },
                      { href: "/dashboard/organization/shipments/pending", icon: Clock, label: "Pending" },
                      { href: "/dashboard/organization/shipments/unassigned", icon: AlertTriangle, label: "Unassigned" },
                      { href: "/dashboard/organization/shipments/assigned", icon: CheckCircle2, label: "Assigned" },
                      { href: "/dashboard/organization/shipments/in-transit", icon: Truck, label: "In Transit" },
                      { href: "/dashboard/organization/shipments/out-for-delivery", icon: MapPin, label: "Out for Delivery" },
                      { href: "/dashboard/organization/shipments/delivered", icon: Package, label: "Delivered" },
                      { href: "/dashboard/organization/shipments/completed", icon: CheckCircle2, label: "Completed" },
                    ]
                  : [
                      { href: "/dashboard/create-shipment", icon: PlusCircle, label: "Create Shipment" },
                      { href: "/dashboard/admin-shipments", icon: FileText, label: "All Shipments" },
                    ];

                return renderExpandableGroup({
                  item,
                  isOpen: shipmentMenuOpen,
                  setIsOpen: setShipmentMenuOpen,
                  isGroupActive: isShipmentRoute,
                  subItems: shipmentSubItems,
                });
              }

              if ((isAdmin && item.label === "Fleet") || (isOrgAdmin && item.label === "Fleet Management")) {
                const fleetSubItems = isOrgAdmin
                  ? [
                      { href: "/dashboard/fleet", icon: LayoutDashboard, label: "Fleet Overview" },
                      { href: "/dashboard/fleet/vehicles", icon: Truck, label: "Vehicles" },
                      { href: "/dashboard/fleet/drivers", icon: Users, label: "Drivers" },
                      { href: "/dashboard/fleet/maintenance", icon: Settings, label: "Maintenance" },
                    ]
                  : [
                      { href: "/dashboard/fleet", icon: LayoutDashboard, label: "Fleet Overview" },
                      { href: "/dashboard/fleet/vehicles", icon: PlusCircle, label: "Vehicles" },
                      { href: "/dashboard/fleet/drivers", icon: Users, label: "Drivers" },
                      { href: "/dashboard/fleet/trips", icon: Package, label: "Trips" },
                      { href: "/dashboard/fleet/fuel", icon: Wallet, label: "Fuel Logs" },
                      { href: "/dashboard/fleet/maintenance", icon: CalendarClock, label: "Maintenance" },
                      { href: "/dashboard/fleet/documents", icon: FileText, label: "Documents" },
                    ];

                return renderExpandableGroup({
                  item,
                  isOpen: fleetMenuOpen,
                  setIsOpen: setFleetMenuOpen,
                  isGroupActive: isFleetRoute,
                  subItems: fleetSubItems,
                });
              }

              if (isOrgAdmin && item.label === "Operations") {
                return renderExpandableGroup({
                  item,
                  isOpen: operationsMenuOpen,
                  setIsOpen: setOperationsMenuOpen,
                  isGroupActive: isOperationsRoute,
                  subItems: [
                    { href: "/dashboard/operations/assignments", icon: PlusCircle, label: "Assignments" },
                    { href: "/dashboard/operations/active-trips", icon: Truck, label: "Active Trips" },
                    { href: "/dashboard/operations/live-tracking", icon: MapPin, label: "Live Tracking" },
                  ],
                });
              }

              if (isOrgAdmin && item.label === "Billing") {
                return renderExpandableGroup({
                  item,
                  isOpen: billingMenuOpen,
                  setIsOpen: setBillingMenuOpen,
                  isGroupActive: isBillingRoute,
                  subItems: [
                    { href: "/dashboard/billing/invoices", icon: Receipt, label: "Invoices" },
                    { href: "/dashboard/billing/payments", icon: CreditCard, label: "Payments" },
                  ],
                });
              }

              return (
                <li key={item.label}>
                  <a
                    href={item.href}
                    aria-label={collapsed ? item.label : undefined}
                    aria-current={isActive ? "page" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateAndCloseMobile(item.href);
                    }}
                    className={`
                      sidebar-item flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer
                      ${collapsed ? "justify-center" : ""}
                      ${isActive ? "sidebar-item-active" : "hover:bg-slate-100/70"}
                      group relative
                    `}
                  >
                    <Icon
                      className={`sidebar-icon h-5 w-5 shrink-0 transition-colors ${
                        isActive ? "text-[#F7941D]" : "text-slate-500 group-hover:text-slate-900"
                      }`}
                    />
                    {!collapsed && (
                      <span
                        className={`sidebar-label text-sm transition-colors truncate ${
                          isActive ? "text-slate-900 font-semibold" : "text-slate-700 group-hover:text-slate-900"
                        }`}
                      >
                        {item.label}
                      </span>
                    )}
                    {collapsed && (
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute left-full ml-2.5 rounded-md border border-white/10 bg-[#0F1A3A] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 z-50"
                      >
                        {item.label}
                      </div>
                    )}
                    {isActive && !collapsed && (
                      <span className="sidebar-active-dot ml-auto h-1.5 w-1.5 rounded-full bg-[#F7941D] shrink-0" />
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Main content padding for desktop */}
      <div
        className="dashboard-sidebar-spacer transition-all duration-300 hidden lg:block"
        style={{ marginLeft: isCollapsed ? 72 : 260 }}
      />
    </>
  );
}
