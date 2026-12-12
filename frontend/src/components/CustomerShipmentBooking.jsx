import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShipmentModal } from "./superAdmin/OrgAdminShipments.jsx";
import { getAllCustomers } from "../services/api.js/customerService.js";

export default function CustomerShipmentBooking() {
  const navigate = useNavigate();
  const user = useMemo(() => JSON.parse(localStorage.getItem("user") || "null"), []);
  const isCustomer =
    String(user?.role || "").trim().toLowerCase().replace(/[-\s]+/g, "_") === "customer";
  const [customers, setCustomers] = useState(() => (user && isCustomer ? [user] : []));

  useEffect(() => {
    if (isCustomer) return;
    getAllCustomers({ limit: 200 })
      .then((res) => setCustomers(res?.data || []))
      .catch(() => setCustomers([]));
  }, [isCustomer]);

  const close = () =>
    navigate(isCustomer ? "/dashboard/tracking" : "/dashboard/organization/shipments/all", {
      replace: true,
    });

  return (
    <div className="min-h-full bg-slate-50">
      <ShipmentModal
        customerMode={isCustomer}
        customers={customers}
        onClose={close}
        onSaved={close}
      />
    </div>
  );
}
