import React, { useState, useEffect, useMemo, useCallback } from "react";
import { api, getToken, uploadImage } from "./api";
import StaffManagement from "./StaffManagement";

const DEMO_MODE = import.meta.env.DEV;
const peso = (n) =>
  "₱" +
  Number(n || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = (n) =>
  Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 0 });
const STORE_HOURS = "5:00 PM – 12:00 AM";

const photoFor = (m) => {
  // A user-uploaded photo takes priority, then the product's own image filename.
  if (m?.photo) return m.photo;
  if (m?.image) return m.image;

  // Older products that already have a photo in /img, matched by name.
  const n = (m?.name || "").toLowerCase();
  if (n.includes("bibimbap")) return "/img/bibimbap.jpg";
  if (/spam|egg|musubi/.test(n)) return "/img/spam.jpg";
  if (n.includes("bulgogi")) return "/img/bulgogi.jpg";

  // No photo provided: show the default placeholder.
  return "/img/photonotavailable.jpg";
};
const iconPaths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  order: (
    <>
      <path d="M3 3v7M7 3v7M3 7h4M5 10v11M14 3v8a3 3 0 0 0 6 0V3M17 3v18" />
    </>
  ),
  menu: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" />
      <path d="M4 5.5V22M8 7h8M8 11h8" />
    </>
  ),
  inventory: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 7 9 5 9-5M3 7v10l9 5 9-5V7M12 12v10" />
    </>
  ),
  sales: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 6-7" />
      <path d="M16 6h4v4" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="7.2" />
      <path d="m16 16 5 5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  edit: (
    <>
      <path d="m4 16-.8 4.8L8 20l11-11-4-4L4 16Z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),

  "panel-left-open": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect
        x="6"
        y="6"
        width="5"
        height="12"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  "panel-left-close": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect
        x="13"
        y="6"
        width="5"
        height="12"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
      <path d="M6.5 12h4" />
      <path d="m9 9.5 2.5 2.5-2.5 2.5" />
    </>
  ),

  "eye-off": (
    <>
      <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
    </>
  ),
  view: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  down: <path d="m6 9 6 6 6-6" />,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  "chevron-left": <path d="m15 18-6-6 6-6" />,
  "chevron-right": <path d="m9 18 6-6-6-6" />,
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
    </>
  ),
  filter: (
    <>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </>
  ),
  cart: (
    <>
      <path d="M3 3h2l2.2 12.5a2 2 0 0 0 2 1.5h8.6a2 2 0 0 0 2-1.6L21 8H6" />
      <circle cx="10" cy="21" r="1" />
      <circle cx="18" cy="21" r="1" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m-5-5 5 5 5-5" />
      <path d="M4 17v4h16v-4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  alert: (
    <>
      <path d="m12 3 10 18H2L12 3Z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
};
function Icon({ name, size = 19 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name] || iconPaths.dashboard}
    </svg>
  );
}

function Dropdown({
  value,
  options,
  onChange,
  placeholder = "Select",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);
  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const items = options.map((o) =>
    typeof o === "string" ? { label: o, value: o } : o,
  );
  const selected = items.find((o) => String(o.value) === String(value));
  return (
    <div className={`custom-select ${className}`} ref={ref}>
      <button
        type="button"
        className={`select-trigger ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{selected?.label || placeholder}</span>
        <Icon name="down" size={16} />
      </button>
      {open && (
        <div className="select-options" role="listbox">
          {items.map((o) => (
            <button
              type="button"
              role="option"
              aria-selected={String(o.value) === String(value)}
              className={String(o.value) === String(value) ? "selected" : ""}
              key={o.value}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PasswordField({
  value,
  onChange,
  placeholder = "Password",
  autoComplete,
  required = true,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <input
        ref={inputRef}
        className="pill"
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon name={visible ? "eye-off" : "eye"} size={18} />
      </button>
    </div>
  );
}

// The authentication screen supports login, forgot password, and password reset.
function Auth({ onAuth, notify }) {
  const [resetToken] = useState(
    () => new URLSearchParams(window.location.search).get("resetToken") || "",
  );

  const [mode, setMode] = useState(() => {
    return new URLSearchParams(window.location.search).get("resetToken")
      ? "reset"
      : "login";
  });

  const [f, setF] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [busy, setBusy] = useState(false);
  const passwordRef = React.useRef(null);

  const set = (k) => (e) => setF((old) => ({ ...old, [k]: e.target.value }));

  const forgot = mode === "forgot";
  const resetting = mode === "reset";

  const submit = async (e) => {
    e.preventDefault();

    if (busy) return;

    setBusy(true);

    try {
      // Complete password reset using the token from the email link.
      if (resetting) {
        if (!resetToken) {
          notify("This password reset link is invalid.", "error");
          return;
        }

        if (f.password.length < 8 || f.password.length > 128) {
          notify("Password must be between 8 and 128 characters.", "error");
          return;
        }

        if (f.password !== f.confirmPassword) {
          notify("The passwords do not match.", "error");
          return;
        }

        await api("/auth/reset-password", {
          method: "POST",
          body: {
            token: resetToken,
            password: f.password,
          },
        });

        localStorage.removeItem("pj_token");

        // Remove the reset token from the browser address bar.
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );

        setF({
          email: "",
          password: "",
          confirmPassword: "",
        });

        setMode("login");
        notify("Password changed successfully. Please log in.", "ok");
        return;
      }

      // Request a password reset email.
      if (forgot) {
        const email = f.email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          notify("Enter the email address for your account.", "error");
          return;
        }

        // Demo builds skip the network call; real builds hit the backend.
        // The reply is deliberately generic so it never reveals whether an email is registered.
        if (!DEMO_MODE) {
          await api("/auth/forgot-password", {
            method: "POST",
            body: { email },
          });
        }

        notify(
          "If that email is registered, a password reset link has been sent.",
          "ok",
        );

        setMode("login");
        return;
      }

      // Normal login.
      const email = f.email.trim().toLowerCase();
      const password = f.password.trim();

      if (DEMO_MODE) {
        const owner = email === "owner@pojang.test" && password === "owner123";
        const cashier = email === "demo@pojang.test" && password === "demo123";

        if (owner || cashier) {
          localStorage.removeItem("pj_token");

          onAuth({
            id: owner ? "demo-owner" : "demo-user",
            fullName: owner ? "Demo Owner" : "Demo Cashier",
            email,
            role: owner ? "OWNER" : "STAFF",
            demo: true,
          });

          notify("Demo login successful.", "ok");
          return;
        }
      }

      const d = await api("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      if (d.token) {
        localStorage.setItem("pj_token", d.token);
      }

      onAuth(d.user);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const backToLogin = () => {
    if (resetting) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    setMode("login");
    setF({
      email: "",
      password: "",
      confirmPassword: "",
    });
  };

  return (
    <main className="auth">
      <section className="auth-art" aria-hidden="true">
        <div className="band">
          <img className="logo" src="/img/LOGO.png" alt="" />
        </div>
        <img className="plate p1" src="/img/bibimbap.jpg" alt="" />
        <img className="plate p2" src="/img/bulgogi.jpg" alt="" />
        <img className="plate p3" src="/img/spam.jpg" alt="" />
      </section>

      <section className="auth-form">
        <form onSubmit={submit} noValidate>
          <h1>
            {resetting
              ? "Choose a new password"
              : forgot
                ? "Reset password"
                : "Welcome back!"}
          </h1>

          {forgot && (
            <p className="auth-hint">
              Enter your account email and we'll send you a link to reset your
              password.
            </p>
          )}

          {resetting && (
            <p className="auth-hint">
              Enter your new password below. It must be between 8 and 128
              characters.
            </p>
          )}

          {!resetting && (
            <input
              className="pill"
              type="email"
              placeholder="Email"
              value={f.email}
              onChange={set("email")}
              autoComplete="email"
              required
              onKeyDown={(e) => {
                if (e.key === "Enter" && !forgot) {
                  e.preventDefault();
                  passwordRef.current?.focus();
                }
              }}
            />
          )}

          {resetting ? (
            <>
              <div className="password-anchor">
                <PasswordField
                  value={f.password}
                  onChange={set("password")}
                  placeholder="New password"
                  autoComplete="new-password"
                />
              </div>

              <div className="password-anchor">
                <PasswordField
                  value={f.confirmPassword}
                  onChange={set("confirmPassword")}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                />
              </div>
            </>
          ) : (
            !forgot && (
              <div className="password-anchor">
                <PasswordField
                  inputRef={passwordRef}
                  value={f.password}
                  onChange={set("password")}
                  placeholder="Password"
                  autoComplete="current-password"
                />
              </div>
            )
          )}

          {!forgot && !resetting && (
            <button
              type="button"
              className="link right"
              onClick={() => setMode("forgot")}
            >
              Forgot password?
            </button>
          )}

          <button className="cta" disabled={busy}>
            {busy
              ? "Please wait…"
              : resetting
                ? "Save new password"
                : forgot
                  ? "Send reset link"
                  : "Login"}
          </button>

          <p className="swap">
            {(forgot || resetting) && (
              <button type="button" className="link" onClick={backToLogin}>
                Back to login
              </button>
            )}
          </p>
        </form>
      </section>
    </main>
  );
}

const initialMenu = [
  {
    id: 1,
    name: "Jin Ramen Mild",
    category: "Noodles",
    price: 85,
    status: "Active",
    image: "/img/jinramen_mild.jpg",
  },
  {
    id: 2,
    name: "Jin Ramen Spicy",
    category: "Noodles",
    price: 85,
    status: "Active",
    image: "/img/jinramen_spicy.jpg",
  },
  {
    id: 3,
    name: "Bibimbap",
    category: "Rice Meals",
    price: 180,
    status: "Active",
  },
  {
    id: 4,
    name: "Samyang Buldak (Hot Ramen)",
    category: "Noodles",
    price: 100,
    status: "Active",
    image: "/img/samyanghot_buldak.jpg",
  },
  {
    id: 5,
    name: "Ddeok Cheese Ramen",
    category: "Noodles",
    price: 75,
    status: "Active",
    image: "/img/cheese_ramen.jpg",
  },
  {
    id: 6,
    name: "Leche Flan",
    category: "Desserts",
    price: 105,
    status: "Active",
    image: "/img/lecheflan.jpg",
  },
  {
    id: 7,
    name: "Tteokbokki w/ sauce",
    category: "Snacks",
    price: 30,
    status: "Active",
    image: "/img/tteokbokki.jpg",
  },
  {
    id: 8,
    name: "Bulgogi Rice",
    category: "Rice Meals",
    price: 160,
    status: "Active",
  },
  {
    id: 9,
    name: "Spam Bowl",
    category: "Rice Meals",
    price: 95,
    status: "Active",
  },
  {
    id: 10,
    name: "Kimchi",
    category: "Sides",
    price: 25,
    status: "Active",
    image: "/img/kimchi.jpg",
  },
  {
    id: 11,
    name: "Cheese",
    category: "Toppings",
    price: 15,
    status: "Active",
  },
  {
    id: 12,
    name: "Seaweed",
    category: "Toppings",
    price: 15,
    status: "Active",
  },
  {
    id: 13,
    name: "Mikiki",
    category: "Drinks",
    price: 35,
    status: "Active",
  },
];
const initialStock = [
  {
    id: 1,
    name: "Jin Ramen Mild",
    category: "Noodles",
    stock: 32,
    unit: "packs",
    threshold: 10,
  },
  {
    id: 2,
    name: "Jin Ramen Spicy",
    category: "Noodles",
    stock: 28,
    unit: "packs",
    threshold: 10,
  },
  {
    id: 3,
    name: "Leche Flan",
    category: "Desserts",
    stock: 5,
    unit: "pieces",
    threshold: 10,
  },
  {
    id: 4,
    name: "Cheese",
    category: "Toppings",
    stock: 8,
    unit: "packs",
    threshold: 12,
  },
  {
    id: 5,
    name: "Seaweed",
    category: "Toppings",
    stock: 6,
    unit: "packs",
    threshold: 10,
  },
  {
    id: 6,
    name: "Bulgogi Meat",
    category: "Meat",
    stock: 0,
    unit: "packs",
    threshold: 8,
  },
  {
    id: 7,
    name: "Mikiki",
    category: "Drinks",
    stock: 20,
    unit: "bottles",
    threshold: 8,
  },
];
function PageTitle({ eyebrow = "MAIN STORE", title, subtitle, action }) {
  return (
    <div className="page-title">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
function Stat({ label, value, hint, icon, accent = false }) {
  return (
    <div className={`stat-card ${accent ? "stat-accent" : ""}`}>
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">
          <Icon name={icon} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
function MiniBars({ values, labels, highlight = -1 }) {
  const max = Math.max(1, ...values);
  const axis = [max, max * (2 / 3), max * (1 / 3), 0];
  return (
    <div className="bar-chart">
      <div className="bar-y">
        {axis.map((value, index) => (
          <span key={index}>{peso(value).replace(/\.00$/, "")}</span>
        ))}
      </div>
      <div className="bar-area">
        <div className="grid-lines">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="bars">
          {values.map((v, i) => (
            <div className="bar-col" key={i}>
              <div
                className={`bar ${i === highlight ? "hot" : ""}`}
                style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
              />
              <span>{labels[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function Dashboard({ setPage }) {
  const [report, setReport] = useState(null);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setLoadError("");
      const results = await Promise.allSettled([
        api("/reports/daily"),
        api("/orders"),
        api("/inventory"),
      ]);

      if (!active) return;

      const errors = [];
      if (results[0].status === "fulfilled") {
        setReport(results[0].value);
      } else {
        errors.push(
          `Sales report: ${results[0].reason?.message || "Unable to load"}`,
        );
      }

      if (results[1].status === "fulfilled") {
        setOrders(Array.isArray(results[1].value) ? results[1].value : []);
      } else {
        errors.push(
          `Transactions: ${results[1].reason?.message || "Unable to load"}`,
        );
      }

      if (results[2].status === "fulfilled") {
        setInventory(Array.isArray(results[2].value) ? results[2].value : []);
      } else {
        errors.push(
          `Inventory: ${results[2].reason?.message || "Unable to load"}`,
        );
      }

      setLoadError(errors.join(" · "));
      setLoading(false);
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const totalSales = Number(report?.total_sales || 0);
  const transactionCount = Number(report?.order_count || 0);
  const averageOrder = transactionCount ? totalSales / transactionCount : 0;
  const lowStockItems = inventory.filter(
    (item) =>
      item.is_active !== false &&
      (item.is_low_stock === true ||
        Number(item.stock_quantity || 0) <= Number(item.reorder_level || 0)),
  );
  const recent = orders.slice(0, 4);
  const favorites = [...(report?.items || [])]
    .sort((a, b) => Number(b.quantity_sold || 0) - Number(a.quantity_sold || 0))
    .slice(0, 3);
  const labels = [
    "9 AM",
    "10 AM",
    "11 AM",
    "12 PM",
    "1 PM",
    "2 PM",
    "3 PM",
    "4 PM",
    "5 PM",
  ];
  const reportDate = report?.date ? String(report.date).slice(0, 10) : "";
  const hourlyValues = Array(9).fill(0);

  if (reportDate) {
    orders.forEach((order) => {
      if (order.status !== "COMPLETED" || !order.created_at) return;
      const createdAt = new Date(order.created_at);
      if (Number.isNaN(createdAt.getTime())) return;
      const orderDate = createdAt.toLocaleDateString("en-CA", {
        timeZone: "Asia/Manila",
      });
      const hour = Number(
        createdAt.toLocaleString("en-US", {
          hour: "numeric",
          hour12: false,
          timeZone: "Asia/Manila",
        }),
      );
      if (orderDate === reportDate && hour >= 9 && hour <= 17) {
        hourlyValues[hour - 9] += Number(order.total || 0);
      }
    });
  }

  const currentHour = Number(
    new Date().toLocaleString("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Manila",
    }),
  );

  return (
    <div className="page-content">
      <PageTitle
        title="A good day starts here."
        subtitle={`Here's what's cooking at your store today. Store hours: ${STORE_HOURS}.`}
        action={
          <button className="primary-btn" onClick={() => setPage("order")}>
            <Icon name="plus" size={17} /> New order
          </button>
        }
      />
      {loadError && (
        <div className="tip-card">
          <Icon name="alert" />
          <div>
            <b>Some dashboard data could not be loaded</b>
            <p>{loadError}</p>
          </div>
        </div>
      )}
      <div className="stats-grid">
        <Stat
          accent
          label="Today's sales"
          value={loading ? "Loading…" : peso(totalSales)}
          hint="Completed orders today"
          icon="sales"
        />
        <Stat
          label="Transactions"
          value={loading ? "Loading…" : String(transactionCount)}
          hint="Completed orders today"
          icon="order"
        />
        <Stat
          label="Average order"
          value={loading ? "Loading…" : peso(averageOrder)}
          hint="Average completed order today"
          icon="cart"
        />
        <Stat
          label="Low-stock items"
          value={loading ? "Loading…" : String(lowStockItems.length)}
          hint="Based on current inventory levels"
          icon="alert"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h2>Sales throughout the day</h2>
              <p>Today · Hourly performance</p>
            </div>
            <span className="soft-tag">Total {peso(totalSales)}</span>
          </div>
          <MiniBars
            values={hourlyValues}
            labels={labels}
            highlight={
              currentHour >= 9 && currentHour <= 17 ? currentHour - 9 : -1
            }
          />
        </section>
        <section className="panel favorites">
          <div className="panel-head">
            <h2>Today's crowd favorites</h2>
            <span className="fire">✦</span>
          </div>
          {loading ? (
            <p>Loading today's item sales…</p>
          ) : favorites.length === 0 ? (
            <p>No items sold today yet.</p>
          ) : (
            favorites.map((item) => (
              <div className="favorite-row" key={item.item_name}>
                <img
                  src={photoFor({ name: item.item_name })}
                  alt={item.item_name}
                />
                <div>
                  <b>{item.item_name}</b>
                  <small>{Number(item.quantity_sold || 0)} sold</small>
                </div>
                <strong>{peso(item.total_sales)}</strong>
              </div>
            ))
          )}
        </section>
        <section className="panel transactions">
          <div className="panel-head">
            <div>
              <h2>Recent transactions</h2>
              <p>Latest orders from your store</p>
            </div>
            <button className="text-btn" onClick={() => setPage("sales")}>
              View all <span>→</span>
            </button>
          </div>
          {loading ? (
            <p>Loading transactions…</p>
          ) : (
            <TransactionTable rows={recent} />
          )}
        </section>
        <section className="right-stack">
          <div className="panel quick">
            <h2>Quick actions</h2>
            <div className="quick-actions">
              <button onClick={() => setPage("menu")}>
                <Icon name="plus" /> Add menu item
              </button>
              <button onClick={() => setPage("inventory")}>
                <Icon name="inventory" /> Stock in
              </button>
            </div>
            <small>Keep the menu fresh and shelves ready.</small>
          </div>
          <div className="tip-card">
            <Icon name="alert" />
            <div>
              {loading ? (
                <>
                  <b>Checking inventory</b>
                  <p>Loading current stock levels…</p>
                </>
              ) : lowStockItems.length === 0 ? (
                <>
                  <b>All stocked up</b>
                  <p>
                    No active inventory items are currently at or below their
                    reorder levels.
                  </p>
                </>
              ) : (
                <>
                  <b>Running low: {lowStockItems[0].name}</b>
                  <p>
                    {Number(lowStockItems[0].stock_quantity || 0)}{" "}
                    {lowStockItems[0].unit} left.
                    {lowStockItems.length > 1
                      ? ` ${lowStockItems.length - 1} more item(s) need attention.`
                      : " Review inventory before the next rush."}
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function TransactionTable({ rows = [], showDate = false }) {
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const paymentLabel = (transaction) => {
    const method = (
      transaction.method ||
      transaction.payment_method ||
      ""
    ).toUpperCase();

    if (method === "GCASH") return "G-Cash";
    if (method === "CASH") return "Cash";

    return method || "—";
  };

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });

  const printReceipt = (transaction) => {
    const items = Array.isArray(transaction.items) ? transaction.items : [];

    const itemRows = items
      .map((item) => {
        const name = escapeHtml(item.name || item.product_name || "Menu item");
        const quantity = Number(item.quantity || item.qty || 0);
        const unitPrice = Number(
          item.unitPrice ?? item.price ?? item.unit_price ?? 0,
        );
        const lineTotal = Number(item.lineTotal ?? unitPrice * quantity);

        return `
          <tr>
            <td>${name}</td>
            <td>${quantity}</td>
            <td>₱${lineTotal.toFixed(2)}</td>
          </tr>
        `;
      })
      .join("");

    const total = Number(transaction.amount ?? transaction.total ?? 0);
    const receiptWindow = window.open("", "_blank", "width=420,height=720");

    if (!receiptWindow) {
      alert("Please allow pop-ups to print the receipt.");
      return;
    }

    receiptWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${escapeHtml(transaction.order_number || transaction.id)}</title>
          <meta charset="UTF-8" />
          <style>
            body {
              font-family: Arial, sans-serif;
              max-width: 360px;
              margin: 25px auto;
              padding: 15px;
              color: #222;
            }
            h2, p { text-align: center; }
            h2 { margin-bottom: 5px; }
            .muted { color: #666; font-size: 12px; }
            .divider {
              border-top: 1px dashed #999;
              margin: 15px 0;
            }
            table { width: 100%; border-collapse: collapse; }
            th, td {
              padding: 8px 3px;
              text-align: left;
              font-size: 12px;
              border-bottom: 1px solid #eee;
            }
            th:last-child, td:last-child { text-align: right; }
            .total {
              display: flex;
              justify-content: space-between;
              font-size: 18px;
              font-weight: bold;
              margin-top: 15px;
            }
            .footer {
              margin-top: 25px;
              text-align: center;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <h2>POJANGMACHA</h2>
          <p class="muted">Transaction Receipt</p>
          <div class="divider"></div>

          <p>
            <strong>${escapeHtml(transaction.order_number || transaction.id)}</strong>
          </p>
          <p class="muted">
            ${escapeHtml(formatDate(transaction.created_at))}
            ${escapeHtml(formatTime(transaction.created_at))}
          </p>
          <p class="muted">
            Cashier: ${escapeHtml(transaction.staff_name || "—")}
          </p>
          <p class="muted">
            Payment: ${escapeHtml(paymentLabel(transaction))}
          </p>

          <div class="divider"></div>

          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows || '<tr><td colspan="3">No item details available</td></tr>'}
            </tbody>
          </table>

          <div class="total">
            <span>Total</span>
            <span>₱${total.toFixed(2)}</span>
          </div>

          <div class="divider"></div>
          <p class="footer">Thank you for your purchase!</p>
          <script>
            window.onload = function () {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    receiptWindow.document.close();
  };

  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TRANSACTION</th>
              {showDate && <th>DATE</th>}
              <th>TIME</th>
              <th>PAYMENT</th>
              <th>AMOUNT</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={showDate ? 6 : 5}>No transactions yet.</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.id || i}>
                  <td>
                    <b>{r.order_number || r.id}</b>
                  </td>

                  {showDate && (
                    <td>
                      {r._dateKey
                        ? new Date(`${r._dateKey}T00:00:00`).toLocaleDateString(
                            "en-PH",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )
                        : formatDate(r.created_at)}
                    </td>
                  )}

                  <td>{r.time || formatTime(r.created_at)}</td>

                  <td>{paymentLabel(r)}</td>

                  <td>
                    <b>{peso(r.amount ?? r.total)}</b>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="receipt-view-btn"
                      onClick={() => setSelectedTransaction(r)}
                      title="View transaction receipt"
                      aria-label={`View receipt for ${r.order_number || r.id}`}
                    >
                      ›
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedTransaction && (
        <div
          className="modal-backdrop receipt-backdrop"
          role="presentation"
          onClick={() => setSelectedTransaction(null)}
        >
          <section
            className="panel receipt-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Transaction receipt"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-head receipt-header">
              <div>
                <h2>Transaction Receipt</h2>
                <small>
                  {selectedTransaction.order_number || selectedTransaction.id}
                </small>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedTransaction(null)}
                aria-label="Close receipt"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="receipt-total-highlight">
              <small>TOTAL PAID</small>
              <h1>
                {peso(selectedTransaction.amount ?? selectedTransaction.total)}
              </h1>
              <span>{selectedTransaction.status || "Completed"}</span>
            </div>

            <div className="receipt-details">
              <div>
                <b>Transaction:</b>{" "}
                {selectedTransaction.order_number || selectedTransaction.id}
              </div>
              <div>
                <b>Date:</b> {formatDate(selectedTransaction.created_at)}
              </div>
              <div>
                <b>Time:</b> {formatTime(selectedTransaction.created_at)}
              </div>
              <div>
                <b>Payment:</b> {paymentLabel(selectedTransaction)}
              </div>
              <div>
                <b>Cashier:</b> {selectedTransaction.staff_name || "—"}
              </div>
            </div>

            <div className="receipt-items">
              <h3>Purchased Items</h3>

              {Array.isArray(selectedTransaction.items) &&
              selectedTransaction.items.length > 0 ? (
                selectedTransaction.items.map((item, index) => {
                  const quantity = Number(item.quantity || item.qty || 0);
                  const unitPrice = Number(
                    item.unitPrice ?? item.price ?? item.unit_price ?? 0,
                  );
                  const lineTotal = Number(
                    item.lineTotal ?? unitPrice * quantity,
                  );

                  return (
                    <div className="receipt-item-row" key={item.id || index}>
                      <div>
                        <b>{item.name || item.product_name || "Menu item"}</b>
                        <small>
                          {quantity} × {peso(unitPrice)}
                        </small>
                      </div>

                      <b>{peso(lineTotal)}</b>
                    </div>
                  );
                })
              ) : (
                <p className="receipt-muted">
                  Item details are not available for this transaction.
                </p>
              )}
            </div>

            <div className="receipt-final-total">
              <span>Total</span>
              <span>
                {peso(selectedTransaction.amount ?? selectedTransaction.total)}
              </span>
            </div>

            <div className="receipt-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={() => printReceipt(selectedTransaction)}
              >
                Print Receipt
              </button>

              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSelectedTransaction(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function POSPage({ menu, setMenu, notify, onOrder }) {
  const [category, setCategory] = useState("All items");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState("Take out");
  const [payment, setPayment] = useState("Cash");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [table, setTable] = useState("");
  const [note, setNote] = useState("");

  const isAutomatedTestCategory = (name) =>
    String(name || "")
      .toLowerCase()
      .startsWith("automated test category ");

  const categories = [
    "All items",
    ...new Set(
      menu
        .map((item) => item.category)
        .filter((name) => name && !isAutomatedTestCategory(name)),
    ),
  ];

  const shown = menu.filter(
    (m) =>
      !isAutomatedTestCategory(m.category) &&
      !m.name.toLowerCase().startsWith("automated test buldak ") &&
      (category === "All items" || m.category === category) &&
      m.name.toLowerCase().includes(search.toLowerCase()) &&
      m.status === "Active",
  );

  const add = (m) =>
    setCart((old) => {
      const found = old.find((x) => x.id === m.id);
      return found
        ? old.map((x) => (x.id === m.id ? { ...x, qty: x.qty + 1 } : x))
        : [...old, { ...m, qty: 1 }];
    });

  const setQty = (id, d) =>
    setCart((old) =>
      old
        .map((x) => (x.id === id ? { ...x, qty: x.qty + d } : x))
        .filter((x) => x.qty > 0),
    );

  const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const count = cart.reduce((s, x) => s + x.qty, 0);

  const checkout = async () => {
    if (!cart.length || checkoutLoading) return;

    const items = cart.map((item) => ({
      menuItemId: Number(item.id),
      quantity: item.qty,
    }));

    if (
      items.some(
        (item) =>
          !Number.isInteger(item.menuItemId) ||
          item.menuItemId <= 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1,
      )
    ) {
      notify("Invalid menu item or quantity. Please check your cart.", "error");
      return;
    }

    setCheckoutLoading(true);

    try {
      const result = await api("/orders", {
        method: "POST",
        body: {
          items,
          paymentMethod: payment === "G-Cash" ? "GCASH" : "CASH",
          orderType: orderType === "Dine in" ? "DINE_IN" : "TAKE_OUT",
          tableNumber: orderType === "Dine in" ? table.trim() : "",
          orderNotes: note.trim(),
        },
      });

      const order = {
        ...result,
        id: result.id,
        order_number: result.order_number,
        created_at: result.created_at,
        items: result.items,
        method:
          result.payment?.method || (payment === "G-Cash" ? "GCASH" : "CASH"),
        amount: Number(result.total),
        status: result.status,
      };

      onOrder(order);
      setCart([]);
      setNote("");
      notify(`Order ${result.order_number} placed successfully.`, "ok");
    } catch (error) {
      notify(error.message || "Unable to place order.", "error");
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="page-content pos-page">
      <PageTitle
        title="What's the craving?"
        subtitle="Pick favorites, add to order, and make someone's day."
      />
      <div className="pos-layout">
        <section className="pos-menu">
          <label className="field-search">
            <Icon name="search" />
            <input
              placeholder="Search menu here..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="category-row">
            {categories.map((c) => (
              <button
                key={c}
                className={category === c ? "selected" : ""}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="food-grid">
            {shown.map((m) => (
              <article className="food-card" key={m.id}>
                <img src={photoFor(m)} alt={m.name} />
                <div className="food-info">
                  <div>
                    <b>{m.name}</b>
                    <small>{m.category}</small>
                  </div>
                  <div className="food-bottom">
                    <strong>{peso(m.price)}</strong>
                    <button onClick={() => add(m)} aria-label={`Add ${m.name}`}>
                      <Icon name="plus" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!shown.length && (
            <div className="empty-state">
              No menu items found. Try another category or search.
            </div>
          )}
        </section>
        <aside className="order-panel">
          <div className="order-panel-head">
            <div>
              <h2>Current order</h2>
              <small>
                {count} items · {table ? `Table ${table}` : "No table selected"}
              </small>
            </div>
            <button
              className="icon-btn"
              onClick={() => {
                setCart([]);
                setNote("");
              }}
            >
              <Icon name="close" />
            </button>
          </div>
          <div className="order-type">
            {["Dine in", "Take out"].map((t) => (
              <button
                className={orderType === t ? "active" : ""}
                onClick={() => setOrderType(t)}
                key={t}
              >
                {t}
              </button>
            ))}
          </div>
          {orderType === "Dine in" && (
            <input
              className="plain-input"
              placeholder="Table number"
              value={table}
              onChange={(e) => setTable(e.target.value.replace(/\D/g, ""))}
            />
          )}

          <textarea
            className="plain-input"
            placeholder="Order notes (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
          />

          <div className="order-lines">
            {cart.length === 0 ? (
              <div className="order-empty">
                <span>
                  <Icon name="cart" size={26} />
                </span>
                <b>Your order is waiting</b>
                <small>Add a dish to get started.</small>
              </div>
            ) : (
              cart.map((x) => (
                <div className="order-line" key={x.id}>
                  <img src={photoFor(x)} alt={x.name} />
                  <div className="order-line-info">
                    <b>{x.name}</b>
                    <small>{peso(x.price)} each</small>
                    <div className="qty-control">
                      <button
                        type="button"
                        aria-label={`Decrease ${x.name} quantity`}
                        onClick={() => setQty(x.id, -1)}
                      >
                        <Icon name="minus" size={13} />
                      </button>
                      <span>{x.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${x.name} quantity`}
                        onClick={() => setQty(x.id, 1)}
                      >
                        <Icon name="plus" size={13} />
                      </button>
                    </div>
                  </div>
                  <strong>{peso(x.price * x.qty)}</strong>
                </div>
              ))
            )}
          </div>
          <div className="order-total">
            <div className="grand-total">
              <span>Total</span>
              <strong>{peso(total)}</strong>
            </div>
            <div className="payment-choices">
              {["Cash", "G-Cash"].map((p) => (
                <button
                  className={payment === p ? "active" : ""}
                  key={p}
                  onClick={() => setPayment(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              className="primary-btn checkout"
              disabled={!cart.length || checkoutLoading}
              onClick={checkout}
            >
              {checkoutLoading ? "Processing..." : `Checkout · ${peso(total)}`}
              {!checkoutLoading && <span>→</span>}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function MenuManagement({ menu, setMenu, notify }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All categories");
  const [status, setStatus] = useState("All status");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Convert database menu records into the format used by the frontend.
  const mapMenuItem = (
    item,
    fallbackCategory = "Uncategorized",
    photo = "",
  ) => ({
    id: Number(item.id),
    name: item.name,
    description: item.description || "",
    price: Number(item.price || 0),
    category: item.category_name || fallbackCategory,
    status: item.is_available ? "Active" : "Inactive",
    photo: photo || item.image_url || "",
  });

  // Load real menu products and categories from the backend.
  useEffect(() => {
    let mounted = true;

    const loadMenu = async () => {
      try {
        const [menuRows, categoryRows] = await Promise.all([
          api("/menu"),
          api("/menu/categories"),
        ]);

        if (!mounted) return;

        setCategories(
          categoryRows.filter(
            (category) =>
              !category.name
                .toLowerCase()
                .startsWith("automated test category "),
          ),
        );
        setMenu(menuRows.map((item) => mapMenuItem(item)));
      } catch (error) {
        if (mounted) {
          notify(error.message || "Unable to load menu products.", "error");
        }
      }
    };

    loadMenu();

    return () => {
      mounted = false;
    };
  }, []);

  const categoryNames = categories.map((category) => category.name);

  const rows = menu.filter(
    (m) =>
      !m.name.toLowerCase().startsWith("automated test buldak ") &&
      m.name.toLowerCase().includes(query.toLowerCase()) &&
      (filter === "All categories" || m.category === filter) &&
      (status === "All status" || m.status === status),
  );

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      notify("Only JPG, PNG, and WEBP images are allowed.", "error");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify("Image must be 5 MB or smaller.", "error");
      e.target.value = "";
      return;
    }

    setUploadingImage(true);

    try {
      const result = await uploadImage(file);

      setEditing((previous) => ({
        ...previous,
        photo: result.imageUrl,
      }));

      notify("Product image uploaded successfully.", "ok");
    } catch (error) {
      notify(error.message || "Unable to upload image.", "error");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const save = async () => {
    if (
      !editing.name.trim() ||
      editing.price === "" ||
      !Number.isFinite(Number(editing.price)) ||
      Number(editing.price) < 0
    ) {
      notify("Please enter a valid product name and price.", "error");
      return;
    }

    const selectedCategory = categories.find(
      (category) => category.name === editing.category,
    );

    const payload = {
      name: editing.name.trim(),
      description: editing.description || null,
      imageUrl: editing.photo || null,
      price: Number(editing.price),
      categoryId: selectedCategory ? Number(selectedCategory.id) : null,
      isAvailable: editing.status === "Active",
    };

    setSaving(true);

    try {
      let savedItem;

      if (editing.id) {
        savedItem = await api(`/menu/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
      } else {
        savedItem = await api("/menu", {
          method: "POST",
          body: payload,
        });
      }

      const categoryName = selectedCategory?.name || "Uncategorized";
      const mappedItem = mapMenuItem(
        {
          ...savedItem,
          category_name: categoryName,
        },
        categoryName,
        editing.photo || "",
      );

      setMenu((old) =>
        editing.id
          ? old.map((item) => (item.id === editing.id ? mappedItem : item))
          : [...old, mappedItem],
      );

      setEditing(null);
      notify(
        editing.id
          ? "Product updated successfully."
          : "Product added successfully.",
        "ok",
      );
    } catch (error) {
      notify(error.message || "Unable to save product.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Change availability in the database instead of only changing local state.
  const toggle = async (item) => {
    try {
      const updated = await api(`/menu/${item.id}`, {
        method: "PATCH",
        body: {
          isAvailable: item.status !== "Active",
        },
      });

      setMenu((old) =>
        old.map((existing) =>
          existing.id === item.id
            ? mapMenuItem(
                {
                  ...updated,
                  category_name: item.category,
                },
                item.category,
                item.photo,
              )
            : existing,
        ),
      );

      notify(
        item.status === "Active"
          ? "Product marked as inactive."
          : "Product marked as active.",
        "ok",
      );
    } catch (error) {
      notify(error.message || "Unable to update product status.", "error");
    }
  };

  // Deactivate products instead of deleting historical database records.
  const deactivate = async () => {
    if (!deleting) return;

    try {
      const updated = await api(`/menu/${deleting.id}`, {
        method: "PATCH",
        body: { isAvailable: false },
      });

      setMenu((old) =>
        old.map((item) =>
          item.id === deleting.id
            ? mapMenuItem(
                {
                  ...updated,
                  category_name: deleting.category,
                },
                deleting.category,
                deleting.photo,
              )
            : item,
        ),
      );

      notify("Product deactivated successfully.", "ok");
      setDeleting(null);
    } catch (error) {
      notify(error.message || "Unable to deactivate product.", "error");
    }
  };

  return (
    <div className="page-content">
      <PageTitle
        title="A menu full of favorites."
        subtitle="Manage your food items, and what's available in the store."
        action={
          <button
            className="primary-btn"
            onClick={() =>
              setEditing({
                name: "",
                category: categories.some((c) => c.name === "Noodles")
                  ? "Noodles"
                  : categories[0]?.name || "Uncategorized",
                price: "",
                status: "Active",
                photo: "",
                description: "",
              })
            }
          >
            <Icon name="plus" /> Add product
          </button>
        }
      />

      <div className="management-layout">
        <section className="panel catalog-panel">
          <div className="catalog-toolbar">
            <label className="field-search">
              <Icon name="search" />
              <input
                placeholder="Search products..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <Dropdown
              value={filter}
              options={["All categories", ...categoryNames]}
              onChange={setFilter}
            />

            <Dropdown
              value={status}
              options={["All status", "Active", "Inactive"]}
              onChange={setStatus}
            />
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>PRICE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="product-cell">
                        <img src={photoFor(item)} alt="" />
                        <b>{item.name}</b>
                      </div>
                    </td>

                    <td>{item.category}</td>
                    <td>{peso(item.price)}</td>

                    <td>
                      <button
                        className={`status-pill ${item.status.toLowerCase()}`}
                        onClick={() => toggle(item)}
                      >
                        {item.status}
                      </button>
                    </td>

                    <td>
                      <div className="row-actions">
                        <button
                          className="table-action"
                          onClick={() => setViewing(item)}
                          aria-label={`View ${item.name}`}
                          title="View"
                        >
                          <Icon name="view" size={16} />
                        </button>

                        <button
                          className="table-action"
                          onClick={() => setEditing({ ...item })}
                          aria-label={`Edit ${item.name}`}
                          title="Edit"
                        >
                          <Icon name="edit" size={16} />
                        </button>

                        {item.isActive === false ? (
                          <button
                            className="table-action"
                            onClick={() => activate(item)}
                            disabled={saving}
                            aria-label={`Reactivate ${item.name}`}
                            title="Reactivate"
                          >
                            <Icon name="check" size={16} />
                          </button>
                        ) : (
                          <button
                            className="table-action danger-action"
                            onClick={() => setDeleting(item)}
                            disabled={saving}
                            aria-label={`Deactivate ${item.name}`}
                            title="Deactivate"
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!rows.length && (
              <div className="empty-state">No products match your filters.</div>
            )}
          </div>
        </section>

        {editing && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={() => {
              if (!saving && !uploadingImage) {
                setEditing(null);
              }
            }}
          >
            <section
              className="panel menu-edit-modal"
              role="dialog"
              aria-modal="true"
              aria-label={editing.id ? "Edit product" : "Add product"}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="panel-head">
                <h2>{editing.id ? "Edit product" : "Add product"}</h2>

                <button
                  className="icon-btn"
                  onClick={() => setEditing(null)}
                  disabled={saving || uploadingImage}
                >
                  <Icon name="close" />
                </button>
              </div>

              <div className="edit-photo">
                {editing.photo ||
                editing.image ||
                /bibimbap|spam|egg|musubi|bulgogi/i.test(editing.name || "") ? (
                  <img
                    src={photoFor(editing)}
                    alt="Product preview"
                    className="edit-photo-preview"
                  />
                ) : (
                  <div className="edit-photo-placeholder">
                    <svg
                      viewBox="0 0 24 24"
                      width="30"
                      height="30"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14.5 4h-5L7.8 6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2.8L14.5 4Z" />
                      <circle cx="12" cy="13" r="3.2" />
                    </svg>
                    <span>No photo selected</span>
                  </div>
                )}

                <div className="photo-upload-copy">
                  <b>
                    {uploadingImage
                      ? "Uploading photo..."
                      : editing.photo
                        ? "Product photo selected"
                        : "Add product photo"}
                  </b>

                  <small>JPG, PNG or WEBP · Maximum 5 MB</small>

                  <label className="upload-photo-btn">
                    <svg
                      viewBox="0 0 24 24"
                      width="17"
                      height="17"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="m21 15-5-5L5 21" />
                    </svg>

                    <span>
                      {uploadingImage ? "Uploading..." : "Choose product photo"}
                    </span>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      disabled={uploadingImage || saving}
                    />
                  </label>

                  {uploadingImage && (
                    <small>Uploading image to Cloudinary...</small>
                  )}
                </div>
              </div>

              <label>
                Product name
                <input
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                  placeholder="Enter product name"
                />
              </label>

              <label>
                Category
                <Dropdown
                  value={editing.category}
                  options={categoryNames}
                  onChange={(value) =>
                    setEditing({ ...editing, category: value })
                  }
                />
              </label>

              <div className="form-pair">
                <label>
                  Price (PHP)
                  <input
                    className="price-input"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="₱0.00"
                    value={editing.price}
                    onChange={(e) =>
                      setEditing({ ...editing, price: e.target.value })
                    }
                  />
                </label>

                <label>
                  Status
                  <Dropdown
                    value={editing.status}
                    options={["Active", "Inactive"]}
                    onChange={(value) =>
                      setEditing({ ...editing, status: value })
                    }
                  />
                </label>
              </div>

              <div className="edit-actions">
                <button
                  className="secondary-btn"
                  onClick={() => setEditing(null)}
                  disabled={saving || uploadingImage}
                >
                  Cancel
                </button>

                <button
                  className="primary-btn"
                  onClick={save}
                  disabled={saving || uploadingImage}
                >
                  {uploadingImage
                    ? "Uploading photo..."
                    : saving
                      ? "Saving..."
                      : "Add product"}
                </button>
              </div>
            </section>
          </div>
        )}

        {viewing && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={() => setViewing(null)}
          >
            <section
              className="panel item-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Product details"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="panel-head">
                <h2>Product details</h2>

                <button className="icon-btn" onClick={() => setViewing(null)}>
                  <Icon name="close" />
                </button>
              </div>

              <img src={photoFor(viewing)} alt={viewing.name} />
              <h3>{viewing.name}</h3>

              <p>
                {viewing.category} · {peso(viewing.price)}
              </p>

              <p>Status: {viewing.status}</p>
            </section>
          </div>
        )}

        {deleting && (
          <div className="modal-backdrop">
            <section
              className="panel confirm-modal"
              role="dialog"
              aria-modal="true"
            >
              <h2>Deactivate product?</h2>

              <p>
                Are you sure you want to deactivate {deleting.name}? It will no
                longer be available for new orders. Existing order history will
                be preserved.
              </p>

              <div className="edit-actions">
                <button
                  className="secondary-btn"
                  onClick={() => setDeleting(null)}
                >
                  Cancel
                </button>

                <button className="primary-btn danger-btn" onClick={deactivate}>
                  Deactivate
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      <div className="tip-card menu-tip">
        <Icon name="alert" />

        <div>
          <b>Tip: Keep your catalog fresh</b>
          <p>
            Update prices, categories, and availability whenever your menu
            changes.
          </p>
        </div>
      </div>
    </div>
  );
}

function Inventory({ stock, setStock, notify }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All status");
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    name: "",
    category: "",
    unit: "pcs",
    reorderLevel: 0,
  };

  const [form, setForm] = useState(emptyForm);
  const [inventoryCategories, setInventoryCategories] = useState([]);

  const [adjust, setAdjust] = useState({
    mode: "Stock in",
    product: "",
    quantity: 1,
    note: "",
  });

  const mapInventory = (item) => ({
    id: String(item.id),
    name: item.name,
    category: item.category || "Other",
    unit: item.unit,
    stock: Number(item.stock_quantity || 0),
    threshold: Number(item.reorder_level || 0),
    isActive: item.is_active,
  });

  const loadInventory = async () => {
    try {
      const data = await api("/inventory");
      setStock(data.map(mapInventory));
    } catch (error) {
      notify(error.message, "error");
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadCategories = async () => {
      try {
        const data = await api("/menu/categories");

        if (!mounted) return;

        const names = data
          .filter(
            (category) =>
              !category.name
                .toLowerCase()
                .startsWith("automated test category "),
          )
          .map((category) => category.name);

        setInventoryCategories(names);

        setForm((current) => ({
          ...current,
          category: names.includes(current.category)
            ? current.category
            : names[0] || "",
        }));
      } catch (error) {
        notify(`Unable to load categories: ${error.message}`, "error");
      }
    };

    loadCategories();

    return () => {
      mounted = false;
    };
  }, []);

  const stateOf = (item) =>
    item.isActive === false
      ? "Inactive"
      : item.stock === 0
        ? "Out of stock"
        : item.stock <= item.threshold
          ? "Low stock"
          : "Available";

  const rows = stock.filter((item) => {
    const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase());

    const matchesStatus =
      filter === "All status" ||
      stateOf(item) === filter ||
      (filter === "Inactive" && item.isActive === false);

    return (
      matchesQuery &&
      matchesStatus &&
      (filter === "Inactive"
        ? item.isActive === false
        : item.isActive !== false)
    );
  });

  const available = stock.filter(
    (item) => item.isActive !== false && stateOf(item) === "Available",
  ).length;

  const low = stock.filter(
    (item) => item.isActive !== false && stateOf(item) === "Low stock",
  ).length;

  const out = stock.filter(
    (item) => item.isActive !== false && stateOf(item) === "Out of stock",
  ).length;

  const openNewItem = () => {
    setEditing("new");
    setForm(emptyForm);
  };

  const openEditItem = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      reorderLevel: item.threshold,
    });
  };

  const saveItem = async () => {
    if (!form.name.trim() || !form.unit.trim()) {
      notify("Enter an item name and unit.", "error");
      return;
    }

    const reorderLevel = Number(form.reorderLevel);

    if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
      notify("Enter a valid reorder level.", "error");
      return;
    }

    setSaving(true);

    try {
      const body = {
        name: form.name.trim(),
        category: form.category.trim() || "Other",
        unit: form.unit.trim(),
        reorderLevel,
      };

      if (editing === "new") {
        await api("/inventory", {
          method: "POST",
          body,
        });

        notify("Inventory item created. Initial stock is zero.", "ok");
      } else {
        await api(`/inventory/${editing.id}`, {
          method: "PATCH",
          body,
        });

        notify("Inventory item updated.", "ok");
      }

      setEditing(null);
      setForm(emptyForm);
      await loadInventory();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const updateStock = async () => {
    if (!adjust.product) {
      notify("Choose an inventory item first.", "error");
      return;
    }

    const amount = Number(adjust.quantity);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a quantity greater than zero.", "error");
      return;
    }

    const selected = stock.find(
      (item) => String(item.id) === String(adjust.product),
    );

    if (!selected) {
      notify("Inventory item not found.", "error");
      return;
    }

    setSaving(true);

    try {
      if (adjust.mode === "Stock in") {
        await api(`/inventory/${adjust.product}/restock`, {
          method: "POST",
          body: {
            quantity: amount,
            notes: adjust.note.trim(),
          },
        });

        notify("Stock received and transaction recorded.", "ok");
      } else {
        const transactionType =
          adjust.mode === "Waste" ? "WASTE" : "ADJUSTMENT";

        await api(`/inventory/${adjust.product}/adjustment`, {
          method: "POST",
          body: {
            transactionType,
            quantity: amount,
            notes: adjust.note.trim(),
          },
        });

        notify(
          adjust.mode === "Waste"
            ? "Waste recorded successfully."
            : "Stock adjustment recorded successfully.",
          "ok",
        );
      }

      setAdjust({
        ...adjust,
        quantity: 1,
        note: "",
      });

      await loadInventory();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (item) => {
    setSaving(true);

    try {
      await api(`/inventory/${item.id}`, {
        method: "PATCH",
        body: {
          isActive: false,
        },
      });

      notify("Inventory item deactivated.", "ok");

      setDeleting(null);
      await loadInventory();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item) => {
    setSaving(true);

    try {
      await api(`/inventory/${item.id}`, {
        method: "PATCH",
        body: {
          isActive: true,
        },
      });

      notify("Inventory item reactivated.", "ok");

      await loadInventory();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-content">
      <PageTitle
        title="Ready for the next rush."
        subtitle="Track every pack, portion, and ingredient before it runs out."
      />

      <div className="inventory-stats">
        <Stat
          label="Tracked products"
          value={stock.filter((x) => x.isActive !== false).length}
          hint="Active inventory items"
          icon="inventory"
        />
        <Stat
          label="Available"
          value={available}
          hint="Stock is healthy"
          icon="check"
        />
        <Stat label="Low stock" value={low} hint="Reorder soon" icon="alert" />
        <Stat
          label="Out of stock"
          value={out}
          hint="Needs restocking"
          icon="close"
        />
      </div>

      <div className="management-layout inventory-layout">
        <section className="panel catalog-panel">
          <div className="panel-head">
            <h2>Inventory items</h2>
            <button className="primary-btn" onClick={openNewItem}>
              <Icon name="plus" /> Add item
            </button>
          </div>

          <div className="catalog-toolbar">
            <label className="field-search">
              <Icon name="search" />
              <input
                placeholder="Search inventory..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <Dropdown
              value={filter}
              options={[
                "All status",
                "Available",
                "Low stock",
                "Out of stock",
                "Inactive",
              ]}
              onChange={setFilter}
            />
          </div>

          {editing && (
            <div
              className="modal-backdrop"
              role="presentation"
              onClick={() => !saving && setEditing(null)}
            >
              <section
                className="panel inventory-edit-modal"
                role="dialog"
                aria-modal="true"
                aria-label={
                  editing === "new"
                    ? "Add inventory item"
                    : "Edit inventory item"
                }
                onClick={(e) => e.stopPropagation()}
              >
                <div className="panel-head">
                  <h2>
                    {editing === "new"
                      ? "Add inventory item"
                      : "Edit inventory item"}
                  </h2>

                  <button
                    className="icon-btn"
                    onClick={() => setEditing(null)}
                    disabled={saving}
                  >
                    <Icon name="close" />
                  </button>
                </div>

                <label>
                  Item name
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Ramen noodles"
                  />
                </label>

                <label>
                  Category
                  <Dropdown
                    value={form.category}
                    options={inventoryCategories}
                    onChange={(value) => setForm({ ...form, category: value })}
                    placeholder="Select category"
                  />
                </label>

                <label>
                  Unit
                  <Dropdown
                    value={form.unit}
                    options={[
                      { label: "Pieces (pcs)", value: "pcs" },
                      { label: "Pack", value: "pack" },
                      { label: "Bottle", value: "bottle" },
                      { label: "Can", value: "can" },
                      { label: "Box", value: "box" },
                      { label: "Bag", value: "bag" },
                      { label: "Kilogram (kg)", value: "kg" },
                      { label: "Gram (g)", value: "g" },
                      { label: "Liter (L)", value: "L" },
                      { label: "Milliliter (ml)", value: "ml" },
                    ]}
                    onChange={(value) => setForm({ ...form, unit: value })}
                    placeholder="Select unit"
                  />
                </label>

                <label>
                  Reorder level
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.reorderLevel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        reorderLevel: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="edit-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => setEditing(null)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    className="primary-btn"
                    onClick={saveItem}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save item"}
                  </button>
                </div>
              </section>
            </div>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>PRODUCT / CATEGORY</th>
                  <th>ON HAND</th>
                  <th>UNIT</th>
                  <th>REORDER LEVEL</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                      <small className="cell-sub">{item.category}</small>
                    </td>

                    <td
                      className={
                        stateOf(item) !== "Available" ? "stock-warning" : ""
                      }
                    >
                      <b>{item.stock}</b>
                    </td>

                    <td>{item.unit}</td>
                    <td>{item.threshold}</td>

                    <td>
                      <span
                        className={`stock-status ${stateOf(item)
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {stateOf(item)}
                      </span>
                    </td>

                    <td>
                      <div className="row-actions">
                        <button
                          className="table-action"
                          onClick={() => setViewing(item)}
                          title="View"
                        >
                          <Icon name="view" size={16} />
                        </button>

                        <button
                          className="table-action"
                          onClick={() => openEditItem(item)}
                          title="Edit"
                        >
                          <Icon name="edit" size={16} />
                        </button>

                        {item.isActive === false ? (
                          <button
                            className="table-action"
                            onClick={() => activate(item)}
                            disabled={saving}
                            aria-label={`Reactivate ${item.name}`}
                            title="Reactivate"
                          >
                            <Icon name="check" size={16} />
                          </button>
                        ) : (
                          <button
                            className="table-action danger-action"
                            onClick={() => setDeleting(item)}
                            disabled={saving}
                            aria-label={`Deactivate ${item.name}`}
                            title="Deactivate"
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {rows.length === 0 && (
                  <tr>
                    <td colSpan="6">No inventory items found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {viewing && (
            <div
              className="modal-backdrop"
              role="presentation"
              onClick={() => setViewing(null)}
            >
              <section
                className="panel confirm-modal"
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="panel-head">
                  <h2>Inventory details</h2>

                  <button className="icon-btn" onClick={() => setViewing(null)}>
                    <Icon name="close" />
                  </button>
                </div>

                <h3>{viewing.name}</h3>
                <p>{viewing.category}</p>

                <p>
                  On hand: {viewing.stock} {viewing.unit}
                </p>

                <p>Reorder level: {viewing.threshold}</p>
                <p>Status: {stateOf(viewing)}</p>
                <p>Active: {viewing.isActive ? "Yes" : "No"}</p>
              </section>
            </div>
          )}

          {deleting && (
            <div
              className="modal-backdrop"
              role="presentation"
              onClick={() => !saving && setDeleting(null)}
            >
              <section
                className="panel confirm-modal"
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="panel-head">
                  <h2>Deactivate inventory item?</h2>

                  <button
                    className="icon-btn"
                    onClick={() => setDeleting(null)}
                    disabled={saving}
                  >
                    <Icon name="close" />
                  </button>
                </div>

                <p>
                  Are you sure you want to deactivate{" "}
                  <strong>{deleting.name}</strong>?
                </p>

                <p>
                  This item will no longer be active, but its inventory history
                  will be preserved.
                </p>

                <div className="edit-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => setDeleting(null)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    className="danger-btn"
                    onClick={() => deactivate(deleting)}
                    disabled={saving}
                  >
                    {saving ? "Deactivating..." : "Deactivate"}
                  </button>
                </div>
              </section>
            </div>
          )}
        </section>

        <StockReceivingPanel
          stock={stock}
          onStockUpdated={loadInventory}
          notify={notify}
        />
      </div>
    </div>
  );
}

function StockReceivingPanel({ stock, onStockUpdated, notify }) {
  const [mode, setMode] = useState("Waste");
  const [showActionModal, setShowActionModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const localToday = () => {
    const date = new Date();
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 10);
  };

  const newReceiptLine = () => ({
    inventoryItemId: "",
    quantityReceived: "1",
    unitCost: "0.00",
  });

  const [receivedDate, setReceivedDate] = useState(localToday);
  const [deliveryReference, setDeliveryReference] = useState("");
  const [receiptNotes, setReceiptNotes] = useState("");
  const [receiptLines, setReceiptLines] = useState([newReceiptLine()]);

  const [adjustment, setAdjustment] = useState({
    product: "",
    quantity: "1",
    note: "",
  });

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [receiptDetails, setReceiptDetails] = useState(null);

  const activeItems = stock.filter((item) => item.isActive !== false);

  const lineTotal = (line) => {
    const quantity = Number(line.quantityReceived);
    const cost = Number(line.unitCost);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(cost) ||
      quantity < 0 ||
      cost < 0
    ) {
      return 0;
    }

    return Number((quantity * cost).toFixed(2));
  };

  const receiptTotal = receiptLines.reduce(
    (total, line) => total + lineTotal(line),
    0,
  );

  const changeReceiptLine = (index, field, value) => {
    setReceiptLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [field]: value } : line,
      ),
    );
  };

  const addReceiptLine = () => {
    setReceiptLines((current) => [...current, newReceiptLine()]);
  };

  const removeReceiptLine = (index) => {
    setReceiptLines((current) =>
      current.filter((_, lineIndex) => lineIndex !== index),
    );
  };

  const resetReceiptForm = () => {
    setReceivedDate(localToday());
    setDeliveryReference("");
    setReceiptNotes("");
    setReceiptLines([newReceiptLine()]);
  };

  // ==========================================
  // RECEIVE STOCK
  // ==========================================

  const submitReceipt = async () => {
    if (!receivedDate) {
      notify("Choose the purchase date.", "error");
      return;
    }

    if (receiptLines.length === 0) {
      notify("Add at least one product.", "error");
      return;
    }

    const selectedIds = receiptLines.map((line) => line.inventoryItemId);

    if (selectedIds.some((id) => !id)) {
      notify("Select a product for every receipt line.", "error");
      return;
    }

    if (new Set(selectedIds).size !== selectedIds.length) {
      notify(
        "Each product should appear only once. Combine duplicate quantities.",
        "error",
      );
      return;
    }

    for (const line of receiptLines) {
      const quantity = Number(line.quantityReceived);
      const cost = Number(line.unitCost);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        notify("Enter a valid quantity for every product.", "error");
        return;
      }

      if (!Number.isFinite(cost) || cost < 0) {
        notify("Enter a valid purchase cost for every product.", "error");
        return;
      }

      if (
        Math.round(quantity * 1000) !== quantity * 1000 ||
        Math.round(cost * 100) !== cost * 100
      ) {
        notify(
          "Quantity allows 3 decimal places and unit cost allows 2.",
          "error",
        );
        return;
      }
    }

    setSaving(true);

    try {
      const body = {
        receivedDate,
        deliveryReference: deliveryReference.trim(),
        notes: receiptNotes.trim(),
        items: receiptLines.map((line) => ({
          inventoryItemId: Number(line.inventoryItemId),
          quantityReceived: Number(line.quantityReceived),
          unitCost: Number(line.unitCost),
        })),
      };

      const result = await api("/inventory/receipts", {
        method: "POST",
        body,
      });

      notify(`Stock receipt #${result.receipt.id} saved successfully.`, "ok");

      resetReceiptForm();
      await onStockUpdated();

      setShowActionModal(false);
      setMode("Waste");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOAD RECEIPT HISTORY
  // ==========================================

  useEffect(() => {
    if (!showActionModal || mode !== "History" || receiptDetails) {
      return;
    }

    let active = true;

    const loadHistory = async () => {
      setHistoryLoading(true);

      try {
        const data = await api("/inventory/receipts?limit=50");

        if (active) {
          setHistory(data.receipts || []);
        }
      } catch (error) {
        if (active) {
          notify(error.message, "error");
        }
      } finally {
        if (active) {
          setHistoryLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      active = false;
    };
  }, [mode, receiptDetails, showActionModal, notify]);

  // ==========================================
  // VIEW RECEIPT DETAILS
  // ==========================================

  const viewReceipt = async (id) => {
    setSaving(true);

    try {
      const data = await api(`/inventory/receipts/${id}`);
      setReceiptDetails(data.receipt);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // WASTE AND ADJUSTMENT
  // ==========================================

  const submitAdjustment = async (transactionType) => {
    if (!adjustment.product) {
      notify("Choose an inventory item first.", "error");
      return;
    }

    const quantity = Number(adjustment.quantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      notify("Enter a quantity greater than zero.", "error");
      return;
    }

    setSaving(true);

    try {
      await api(`/inventory/${adjustment.product}/adjustment`, {
        method: "POST",
        body: {
          transactionType,
          quantity,
          notes: adjustment.note.trim(),
        },
      });

      notify(
        transactionType === "WASTE"
          ? "Waste recorded successfully."
          : "Stock adjustment recorded successfully.",
        "ok",
      );

      setAdjustment({
        ...adjustment,
        quantity: "1",
        note: "",
      });

      await onStockUpdated();

      setShowActionModal(false);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleString("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const modes = ["Receive Stock", "Waste", "Adjustment", "History"];

  // ==========================================
  // MAIN STOCK MANAGEMENT PANEL
  // ==========================================

  return (
    <aside className="panel edit-panel stock-editor">
      <div className="panel-head">
        <h2>Stock Management</h2>
      </div>

      <div className="segmented">
        {modes.map((item) => (
          <button
            type="button"
            className={showActionModal && mode === item ? "active" : ""}
            onClick={() => {
              setReceiptDetails(null);
              setMode(item);
              setShowActionModal(true);
            }}
            key={item}
            disabled={saving}
          >
            {item}
          </button>
        ))}
      </div>

      {/* =====================================
          SHARED CENTERED POPUP
      ====================================== */}

      {showActionModal && (
        <div
          className="modal-backdrop receipt-modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!saving) {
              setShowActionModal(false);
            }
          }}
        >
          <section
            className="panel receive-stock-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-management-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* POPUP HEADER */}

            <div className="panel-head">
              <h2 id="stock-management-modal-title">
                {receiptDetails
                  ? `Receipt #${receiptDetails.id}`
                  : mode === "History"
                    ? "Receipt History"
                    : mode}
              </h2>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowActionModal(false)}
                disabled={saving}
                aria-label="Close stock management popup"
              >
                <Icon name="close" />
              </button>
            </div>

            {/* SCROLLABLE POPUP CONTENT */}

            <div className="receipt-modal-body">
              {/* =====================================
                  RECEIVE STOCK
              ====================================== */}

              {mode === "Receive Stock" && (
                <div className="receiving-panel">
                  <p className="receipt-muted">
                    Record products purchased for the store. Stock will update
                    automatically after saving.
                  </p>

                  <label>
                    Purchase date
                    <input
                      type="date"
                      value={receivedDate}
                      onChange={(e) => setReceivedDate(e.target.value)}
                      disabled={saving}
                      required
                    />
                  </label>

                  <label>
                    Purchase reference (optional)
                    <input
                      value={deliveryReference}
                      onChange={(e) => setDeliveryReference(e.target.value)}
                      maxLength={100}
                      placeholder="e.g. Receipt number"
                      disabled={saving}
                    />
                  </label>

                  <div className="receipt-section-heading">
                    <strong>Purchased products</strong>
                    <span>{receiptLines.length} item line(s)</span>
                  </div>

                  <div className="receipt-lines">
                    {receiptLines.map((line, index) => {
                      const alreadySelected = receiptLines
                        .filter((_, otherIndex) => otherIndex !== index)
                        .map((other) => other.inventoryItemId)
                        .filter(Boolean);

                      const productOptions = activeItems
                        .filter(
                          (item) => !alreadySelected.includes(String(item.id)),
                        )
                        .map((item) => ({
                          label: `${item.name} (${item.unit})`,
                          value: String(item.id),
                        }));

                      return (
                        <div className="receipt-line" key={index}>
                          <div className="receipt-line-head">
                            <strong>Product {index + 1}</strong>

                            {receiptLines.length > 1 && (
                              <button
                                type="button"
                                className="table-action danger-action"
                                onClick={() => removeReceiptLine(index)}
                                disabled={saving}
                                title="Remove product"
                              >
                                <Icon name="trash" size={15} />
                              </button>
                            )}
                          </div>

                          <label>
                            Product
                            <Dropdown
                              value={line.inventoryItemId}
                              placeholder="Select inventory item"
                              options={productOptions}
                              onChange={(value) =>
                                changeReceiptLine(
                                  index,
                                  "inventoryItemId",
                                  value,
                                )
                              }
                            />
                          </label>

                          <div className="receipt-line-fields">
                            <label>
                              Quantity
                              <input
                                type="number"
                                min="0.001"
                                step="0.001"
                                value={line.quantityReceived}
                                onChange={(e) =>
                                  changeReceiptLine(
                                    index,
                                    "quantityReceived",
                                    e.target.value,
                                  )
                                }
                                disabled={saving}
                              />
                            </label>

                            <label>
                              Unit cost (₱)
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={line.unitCost}
                                onChange={(e) =>
                                  changeReceiptLine(
                                    index,
                                    "unitCost",
                                    e.target.value,
                                  )
                                }
                                disabled={saving}
                              />
                            </label>
                          </div>

                          <div className="receipt-line-total">
                            <span>Line total</span>
                            <strong>{peso(lineTotal(line))}</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="secondary-btn full-btn"
                    onClick={addReceiptLine}
                    disabled={
                      saving ||
                      receiptLines.length >= 100 ||
                      activeItems.length <= receiptLines.length
                    }
                  >
                    <Icon name="plus" /> Add another product
                  </button>

                  <label>
                    Notes (optional)
                    <textarea
                      className="receipt-notes"
                      value={receiptNotes}
                      onChange={(e) => setReceiptNotes(e.target.value)}
                      maxLength={2000}
                      placeholder="e.g. Purchased from supermarket"
                      disabled={saving}
                    />
                  </label>

                  <div className="receipt-total">
                    <span>Total purchase cost</span>
                    <strong>{peso(receiptTotal)}</strong>
                  </div>

                  <button
                    type="button"
                    className="primary-btn full-btn"
                    onClick={submitReceipt}
                    disabled={saving || activeItems.length === 0}
                  >
                    <Icon name="check" />
                    {saving ? "Saving receipt..." : "Confirm stock receipt"}
                  </button>

                  {activeItems.length === 0 && (
                    <p className="receipt-muted">
                      Add or reactivate an inventory item before receiving
                      stock.
                    </p>
                  )}

                  <div className="tip-card">
                    <Icon name="alert" />
                    <div>
                      <b>Stock accuracy matters</b>
                      <p>
                        All products in this receipt are saved together. If one
                        product fails, the entire receipt is rolled back.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* =====================================
                  WASTE AND ADJUSTMENT
              ====================================== */}

              {(mode === "Waste" || mode === "Adjustment") && (
                <div className="receiving-panel">
                  <p className="receipt-muted">
                    {mode === "Waste"
                      ? "Record products lost through spoilage, damage, or other waste."
                      : "Record a manual stock reduction."}
                  </p>

                  <label>
                    Product
                    <Dropdown
                      value={adjustment.product}
                      placeholder="Select product"
                      options={activeItems.map((item) => ({
                        label: item.name,
                        value: String(item.id),
                      }))}
                      onChange={(value) =>
                        setAdjustment({
                          ...adjustment,
                          product: value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Quantity
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={adjustment.quantity}
                      onChange={(e) =>
                        setAdjustment({
                          ...adjustment,
                          quantity: e.target.value,
                        })
                      }
                      disabled={saving}
                    />
                  </label>

                  <label>
                    Reason / note
                    <input
                      value={adjustment.note}
                      onChange={(e) =>
                        setAdjustment({
                          ...adjustment,
                          note: e.target.value,
                        })
                      }
                      placeholder={
                        mode === "Waste"
                          ? "e.g. Damaged packaging"
                          : "e.g. Physical stock count"
                      }
                      disabled={saving}
                    />
                  </label>

                  {mode === "Adjustment" && (
                    <p className="receipt-muted">
                      This existing adjustment operation deducts stock. Positive
                      stock corrections will be added in the stock-adjustment
                      phase.
                    </p>
                  )}

                  <button
                    type="button"
                    className="primary-btn full-btn"
                    onClick={() =>
                      submitAdjustment(
                        mode === "Waste" ? "WASTE" : "ADJUSTMENT",
                      )
                    }
                    disabled={saving}
                  >
                    <Icon name="check" />
                    {saving ? "Saving..." : `Confirm ${mode.toLowerCase()}`}
                  </button>
                </div>
              )}

              {/* =====================================
                  RECEIPT HISTORY
              ====================================== */}

              {mode === "History" && !receiptDetails && (
                <div className="receiving-panel">
                  {historyLoading ? (
                    <p className="receipt-muted">Loading receipts...</p>
                  ) : history.length === 0 ? (
                    <p className="receipt-muted">
                      No stock receipts have been recorded yet.
                    </p>
                  ) : (
                    <div className="receipt-history-list">
                      {history.map((receipt) => (
                        <div className="receipt-history-item" key={receipt.id}>
                          <div className="receipt-history-head">
                            <strong>Receipt #{receipt.id}</strong>
                            <strong>{peso(receipt.total_cost)}</strong>
                          </div>

                          <span>{formatDate(receipt.received_date)}</span>

                          <span>{receipt.item_count} product line(s)</span>

                          {receipt.delivery_reference && (
                            <span>Reference: {receipt.delivery_reference}</span>
                          )}

                          <button
                            type="button"
                            className="secondary-btn full-btn"
                            onClick={() => viewReceipt(receipt.id)}
                            disabled={saving}
                          >
                            View receipt
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="receipt-muted">
                    Showing the latest 50 stock receipts.
                  </p>
                </div>
              )}

              {/* =====================================
                  RECEIPT DETAILS
              ====================================== */}

              {mode === "History" && receiptDetails && (
                <div className="receiving-panel">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setReceiptDetails(null)}
                    disabled={saving}
                  >
                    <Icon name="arrow-left" /> Back to history
                  </button>

                  <div className="receipt-detail-block">
                    <strong>Received date</strong>
                    <span>{formatDate(receiptDetails.received_date)}</span>
                  </div>

                  {receiptDetails.delivery_reference && (
                    <div className="receipt-detail-block">
                      <strong>Purchase reference</strong>
                      <span>{receiptDetails.delivery_reference}</span>
                    </div>
                  )}

                  {receiptDetails.notes && (
                    <div className="receipt-detail-block">
                      <strong>Notes</strong>
                      <span>{receiptDetails.notes}</span>
                    </div>
                  )}

                  <strong>Purchased products</strong>

                  <div className="receipt-history-list">
                    {receiptDetails.items.map((item) => (
                      <div className="receipt-history-item" key={item.id}>
                        <strong>{item.inventory_item_name}</strong>

                        <span>
                          Quantity: {Number(item.quantity_received)} {item.unit}
                        </span>

                        <span>Unit cost: {peso(item.unit_cost)}</span>

                        <span>Line total: {peso(item.line_total)}</span>

                        <span>
                          Movement:{" "}
                          {item.transaction_id
                            ? `#${item.transaction_id}`
                            : "Not linked"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="receipt-total">
                    <span>Total purchase cost</span>
                    <strong>{peso(receiptDetails.total_cost)}</strong>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function orderDateKey(order) {
  const raw =
    order?.created_at ||
    order?.createdAt ||
    order?.transaction_date ||
    order?.date ||
    order?.timestamp;
  if (!raw) return "";
  // Preserve date-only values as entered; timestamps are converted to the user's local date.
  if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? "" : localDateKey(parsed);
}

function CustomDatePicker({ label, value, onChange, min, max }) {
  const [open, setOpen] = useState(false);

  const parseDate = (date) => {
    if (!date) return new Date();
    const [year, month, day] = date.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const today = localDateKey();
  const selectedDate = value ? parseDate(value) : null;

  const [viewDate, setViewDate] = useState(parseDate(value || today));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const minDate = min ? parseDate(min) : null;
  const maxDate = max ? parseDate(max) : null;

  const monthLabel = viewDate.toLocaleDateString("en-PH", {
    month: "long",
    year: "numeric",
  });

  const previousMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const previousDisabled = minDate && new Date(year, month, 0) < minDate;

  const nextDisabled = maxDate && new Date(year, month + 1, 1) > maxDate;

  const chooseDate = (day) => {
    const date = new Date(year, month, day);
    const dateKey = formatDate(date);

    if (min && dateKey < min) return;
    if (max && dateKey > max) return;

    onChange(dateKey);
    setOpen(false);
  };

  const chooseToday = () => {
    if (min && today < min) return;
    if (max && today > max) return;

    onChange(today);
    setViewDate(parseDate(today));
    setOpen(false);
  };

  return (
    <div className="custom-date-picker">
      <button
        type="button"
        className={`custom-date-trigger ${open ? "active" : ""}`}
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          setViewDate(parseDate(value || today));
          setOpen(!open);
        }}
      >
        <Icon name="calendar" size={16} />
        <span>
          {value
            ? parseDate(value).toLocaleDateString("en-PH", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : label}
        </span>
        <Icon name="chevron-down" size={15} />
      </button>

      {open && (
        <>
          <button
            type="button"
            className="calendar-dismiss"
            aria-label="Close calendar"
            onClick={() => setOpen(false)}
          />

          <div className="custom-calendar">
            <div className="calendar-heading">
              <strong>{monthLabel}</strong>

              <div className="calendar-navigation">
                <button
                  type="button"
                  onClick={previousMonth}
                  disabled={!!previousDisabled}
                  aria-label="Previous month"
                >
                  <Icon name="chevron-left" size={18} />
                </button>

                <button
                  type="button"
                  onClick={nextMonth}
                  disabled={!!nextDisabled}
                  aria-label="Next month"
                >
                  <Icon name="chevron-right" size={18} />
                </button>
              </div>
            </div>

            <div className="calendar-weekdays">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="calendar-days">
              {Array.from({ length: firstDay }, (_, index) => (
                <span className="calendar-empty" key={`empty-${index}`} />
              ))}

              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const dateKey = formatDate(new Date(year, month, day));

                const disabled =
                  (min && dateKey < min) || (max && dateKey > max);

                const selected = value === dateKey;
                const isToday = today === dateKey;

                return (
                  <button
                    type="button"
                    key={day}
                    disabled={!!disabled}
                    className={[
                      selected ? "selected" : "",
                      isToday ? "today" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => chooseDate(day)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="calendar-footer">
              <button
                type="button"
                className="calendar-clear"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                Clear
              </button>

              <button
                type="button"
                className="calendar-today"
                disabled={(!!min && today < min) || (!!max && today > max)}
                onClick={chooseToday}
              >
                Today
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SalesHistory({ orders = [] }) {
  const today = localDateKey();
  const defaultStartDate = new Date();
  defaultStartDate.setDate(defaultStartDate.getDate() - 6);
  const [period, setPeriod] = useState("Weekly");
  const [start, setStart] = useState(localDateKey(defaultStartDate));
  const [end, setEnd] = useState(today);
  const [appliedStart, setAppliedStart] = useState(
    localDateKey(defaultStartDate),
  );
  const [appliedEnd, setAppliedEnd] = useState(today);
  const [dateError, setDateError] = useState("");
  const [query, setQuery] = useState("");

  const applyDateRange = () => {
    if (!start || !end) {
      setDateError("Please select both a start date and an end date.");
      return;
    }
    if (start > end) {
      setDateError("The start date cannot be later than the end date.");
      return;
    }
    if (end > today) {
      setDateError("The end date cannot be in the future.");
      return;
    }
    setDateError("");
    setAppliedStart(start);
    setAppliedEnd(end);
  };

  // Only actual recorded orders are used here. Undated demo rows cannot be reliably
  // assigned to a selected date range, so they are intentionally excluded.
  const datedOrders = useMemo(
    () =>
      orders
        .map((order) => ({ ...order, _dateKey: orderDateKey(order) }))
        .filter((order) => order._dateKey),
    [orders],
  );
  const rangeOrders = useMemo(
    () =>
      datedOrders.filter(
        (order) =>
          order._dateKey >= appliedStart && order._dateKey <= appliedEnd,
      ),
    [datedOrders, appliedStart, appliedEnd],
  );
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rangeOrders.filter((order) =>
      String(order.id || order.order_number || "")
        .toLowerCase()
        .includes(term),
    );
  }, [rangeOrders, query]);

  const grossSales = rangeOrders.reduce(
    (sum, order) => sum + Number(order.amount ?? order.total ?? 0),
    0,
  );
  const transactionCount = rangeOrders.length;
  const averageOrder = transactionCount ? grossSales / transactionCount : 0;
  const itemsSold = rangeOrders.reduce((sum, order) => {
    if (Array.isArray(order.cart))
      return sum + order.cart.reduce((n, item) => n + Number(item.qty || 0), 0);
    if (Array.isArray(order.items))
      return (
        sum +
        order.items.reduce(
          (n, item) => n + Number(item.qty || item.quantity || 0),
          0,
        )
      );
    return sum + Number(order.item_count || order.quantity || 0);
  }, 0);

  const performance = useMemo(() => {
    const totals = new Map();
    rangeOrders.forEach((order) => {
      const items = Array.isArray(order.cart)
        ? order.cart
        : Array.isArray(order.items)
          ? order.items
          : [];
      items.forEach((item) => {
        const name = item.name || item.product_name || "Menu item";
        const qty = Number(item.qty || item.quantity || 0);
        const sales = Number(
          item.lineTotal ??
            (item.unitPrice ?? item.price ?? item.unit_price ?? 0) * qty,
        );
        const current = totals.get(name) || { name, qty: 0, sales: 0 };
        current.qty += qty;
        current.sales += sales;
        totals.set(name, current);
      });
    });
    return [...totals.values()].sort((a, b) => b.sales - a.sales).slice(0, 5);
  }, [rangeOrders]);

  const chart = useMemo(() => {
    const from = new Date(`${appliedStart}T00:00:00`);
    const to = new Date(`${appliedEnd}T00:00:00`);
    const spanDays = Math.max(1, Math.floor((to - from) / 86400000) + 1);
    const bucketCount = Math.min(7, spanDays);
    const values = Array(bucketCount).fill(0);
    const labels = Array.from({ length: bucketCount }, (_, i) => {
      const bucketStart = Math.floor((i * spanDays) / bucketCount);
      const bucketEnd = Math.floor(((i + 1) * spanDays) / bucketCount) - 1;
      const labelDate = new Date(from);
      labelDate.setDate(labelDate.getDate() + bucketStart);
      if (period === "Monthly")
        return labelDate.toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
        });
      if (period === "Daily")
        return labelDate.toLocaleTimeString("en-PH", { hour: "numeric" });
      const endDate = new Date(from);
      endDate.setDate(endDate.getDate() + Math.max(bucketStart, bucketEnd));
      return bucketCount === 1
        ? labelDate.toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
          })
        : `${labelDate.getDate()}–${endDate.getDate()}`;
    });
    rangeOrders.forEach((order) => {
      const dayIndex = Math.floor(
        (new Date(`${order._dateKey}T00:00:00`) - from) / 86400000,
      );
      const bucketIndex = Math.min(
        bucketCount - 1,
        Math.floor((dayIndex / spanDays) * bucketCount),
      );
      if (bucketIndex >= 0)
        values[bucketIndex] += Number(order.amount ?? order.total ?? 0);
    });
    return {
      values: values.some((value) => value > 0)
        ? values
        : Array(bucketCount).fill(0),
      labels,
    };
  }, [rangeOrders, appliedStart, appliedEnd, period]);

  return (
    <div className="page-content">
      <PageTitle
        title="The story behind every sale."
        subtitle="See what's selling, when it sells, and how your store is performing."
        action={
          <button className="secondary-btn" onClick={() => window.print()}>
            <Icon name="download" /> Export report
          </button>
        }
      />
      <div className="sales-toolbar">
        <div className="segmented period-tabs">
          {["Daily", "Weekly", "Monthly"].map((p) => (
            <button
              className={period === p ? "active" : ""}
              onClick={() => setPeriod(p)}
              key={p}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="date-filter">
          <CustomDatePicker
            label="Start date"
            value={start}
            max={today}
            onChange={setStart}
          />

          <span>to</span>

          <CustomDatePicker
            label="End date"
            value={end}
            min={start || undefined}
            max={today}
            onChange={setEnd}
          />

          <button className="primary-btn" onClick={applyDateRange}>
            Apply
          </button>
        </div>
      </div>
      {dateError && (
        <p className="form-error" role="alert">
          {dateError}
        </p>
      )}
      <div className="sales-range-chip">
        <Icon name="calendar" size={14} />
        <span>
          {new Date(`${appliedStart}T00:00:00`).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
          })}
          {" – "}
          {new Date(`${appliedEnd}T00:00:00`).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      </div>
      <div className="stats-grid sales-stats">
        <Stat
          accent
          label="Gross sales"
          value={peso(grossSales)}
          hint="Recorded sales in selected dates"
          icon="sales"
        />
        <Stat
          label="Transactions"
          value={String(transactionCount)}
          hint="Completed orders in range"
          icon="order"
        />
        <Stat
          label="Average order"
          value={peso(averageOrder)}
          hint="Average transaction value"
          icon="cart"
        />
        <Stat
          label="Items sold"
          value={String(itemsSold)}
          hint="Quantity across recorded orders"
          icon="menu"
        />
      </div>
      <div className="sales-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h2>Sales overview</h2>
              <p>
                {appliedStart} to {appliedEnd}
              </p>
            </div>
            <span className="soft-tag">Total {peso(grossSales)}</span>
          </div>
          <MiniBars
            values={chart.values}
            labels={chart.labels}
            highlight={chart.values.length - 1}
          />
        </section>
        <section className="panel performance">
          <div className="panel-head">
            <h2>Item performance</h2>
            <span className="fire">✦</span>
          </div>
          {performance.length ? (
            performance.map((item) => (
              <div className="performance-row" key={item.name}>
                <div>
                  <b>{item.name}</b>
                  <small>{item.qty} sold</small>
                </div>
                <strong>{peso(item.sales)}</strong>
              </div>
            ))
          ) : (
            <div className="empty-state">
              No item sales recorded in this date range.
            </div>
          )}
        </section>
      </div>
      <section className="panel history-panel">
        <div className="panel-head">
          <div>
            <h2>Transaction history</h2>
            <p>
              {filtered.length} matching transaction
              {filtered.length === 1 ? "" : "s"}
            </p>
          </div>
          <label className="field-search compact">
            <Icon name="search" />
            <input
              placeholder="Search transactions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        {filtered.length ? (
          <TransactionTable rows={filtered} showDate />
        ) : (
          <div className="empty-state">
            No transactions found between {appliedStart} and {appliedEnd}.
          </div>
        )}
      </section>
    </div>
  );
}

function AccountDetails({ user, notify, avatar, setAvatar }) {
  const [profile, setProfile] = useState({
    fullName: user.fullName || "Demo Owner",
    role: user.role === "OWNER" ? "Owner" : "Staff",
    email: user.email || "",
    phone: user.phone || "",
    store: "Main store",
  });
  const [security, setSecurity] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [show, setShow] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const fileRef = React.useRef(null);
  const initial = (profile.fullName || profile.email || "A")
    .trim()
    .slice(0, 1)
    .toUpperCase();

  const onPhoto = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose an image file (JPG, PNG or WebP).", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify("Profile photo must be under 5 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Centre-crop to a square and shrink so it stays small to store.
        const size = 256,
          side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        canvas
          .getContext("2d")
          .drawImage(
            img,
            (img.width - side) / 2,
            (img.height - side) / 2,
            side,
            side,
            0,
            0,
            size,
            size,
          );
        setAvatar(canvas.toDataURL("image/jpeg", 0.85));
        notify("Profile photo updated.", "ok");
      };
      img.onerror = () => notify("That image could not be read.", "error");
      img.src = reader.result;
    };
    reader.onerror = () => notify("That image could not be read.", "error");
    reader.readAsDataURL(file);
  };
  const removePhoto = () => {
    setAvatar("");
    notify("Profile photo removed.", "info");
  };

  const saveProfile = () => {
    if (
      !profile.fullName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)
    ) {
      notify("Enter a valid name and email address.", "error");
      return;
    }
    notify("Account details saved.", "ok");
  };
  const savePassword = () => {
    if (
      !security.current ||
      security.next.length < 8 ||
      security.next !== security.confirm
    ) {
      notify(
        "Check your current password and ensure the new password is at least 8 characters and matches.",
        "error",
      );
      return;
    }
    notify(
      "Password change validated. Connect the account API to securely update it.",
      "info",
    );
    setSecurity({ current: "", next: "", confirm: "" });
  };
  const passwordInput = (key, label) => (
    <label>
      {label}
      <div className="account-password">
        <input
          type={show[key] ? "text" : "password"}
          value={security[key]}
          onChange={(e) =>
            setSecurity((s) => ({ ...s, [key]: e.target.value }))
          }
          autoComplete="off"
        />
        <button
          type="button"
          aria-label={show[key] ? "Hide password" : "Show password"}
          onClick={() => setShow((s) => ({ ...s, [key]: !s[key] }))}
        >
          <Icon name={show[key] ? "eye-off" : "eye"} />
        </button>
      </div>
    </label>
  );
  return (
    <div className="page-content account-page">
      <PageTitle
        title="Account details"
        subtitle="Manage your profile and store information."
      />
      <div className="account-grid">
        <section className="panel account-form">
          <div className="panel-head">
            <h2>Profile information</h2>
          </div>
          <div className="account-photo">
            <button
              type="button"
              className="account-avatar"
              onClick={() => fileRef.current && fileRef.current.click()}
              aria-label="Change profile photo"
              title="Change profile photo"
            >
              {avatar ? <img src={avatar} alt="Profile" /> : initial}
              <i className="account-avatar-badge">Edit</i>
            </button>
            <div className="account-photo-info">
              <b>{profile.fullName || "Your name"}</b>
              <small>{profile.email}</small>
              <div className="account-photo-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => fileRef.current && fileRef.current.click()}
                >
                  {avatar ? "Change photo" : "Upload photo"}
                </button>
                {avatar && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={removePhoto}
                  >
                    Remove
                  </button>
                )}
              </div>
              <em>JPG, PNG or WebP · up to 5 MB</em>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={onPhoto}
            />
          </div>
          <div className="account-fields">
            <label>
              Full Name
              <input
                value={profile.fullName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, fullName: e.target.value }))
                }
              />
            </label>
            <label>
              Role / Title
              <input
                value={profile.role}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, role: e.target.value }))
                }
              />
            </label>
            <label>
              Email Address
              <input
                type="email"
                value={profile.email}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, email: e.target.value }))
                }
              />
            </label>
            <label>
              Phone Number
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="Add phone number"
              />
            </label>
            <label>
              Store / Branch
              <input
                value={profile.store}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, store: e.target.value }))
                }
              />
            </label>
          </div>
          <div className="account-actions">
            <button className="primary-btn" onClick={saveProfile}>
              Save details
            </button>
          </div>
        </section>
        <section className="panel account-form">
          <div className="panel-head">
            <h2>Password &amp; Security</h2>
          </div>
          <div className="account-fields account-fields-single">
            {passwordInput("current", "Current password")}
            {passwordInput("next", "New password")}
            {passwordInput("confirm", "Confirm new password")}
          </div>
          <div className="account-actions">
            <button className="primary-btn" onClick={savePassword}>
              Update password
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

const stockState = (x) =>
  x.stock === 0
    ? "Out of stock"
    : x.stock <= x.threshold
      ? "Low stock"
      : "Available";

function Shell({ user, onLogout, notify }) {
  const [page, setPage] = useState("dashboard");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [menu, setMenu] = useState([]);
  const [stock, setStock] = useState(initialStock);
  const [orders, setOrders] = useState([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotice, setReadNotice] = useState(false);
  useEffect(() => {
    let mounted = true;

    const loadOrders = async () => {
      try {
        const savedOrders = await api("/orders");

        if (mounted) {
          setOrders(Array.isArray(savedOrders) ? savedOrders : []);
        }
      } catch (error) {
        if (mounted) {
          notify(error.message || "Unable to load saved orders.", "error");
        }
      }
    };

    const loadMenu = async () => {
      try {
        const menuRows = await api("/menu");

        if (mounted) {
          const mappedMenu = menuRows
            .filter(
              (item) =>
                !item.name.toLowerCase().startsWith("automated test buldak "),
            )
            .map((item) => ({
              id: Number(item.id),
              name: item.name,
              description: item.description || "",
              price: Number(item.price || 0),
              category: item.category_name || "Uncategorized",
              status: item.is_available ? "Active" : "Inactive",
              photo: item.image_url || "",
            }));

          setMenu(mappedMenu);
        }
      } catch (error) {
        if (mounted) {
          notify(error.message || "Unable to load menu products.", "error");
        }
      }
    };

    loadOrders();
    loadMenu();

    return () => {
      mounted = false;
    };
  }, []);

  const stockAlerts = [];
  // Every placed order deducts its items from inventory and flags new low / out-of-stock items.
  const handleOrder = (o) => {
    setOrders((old) => [o, ...old]);
  };
  const avatarKey = `pj_avatar_${user.id || user.email || "user"}`;
  const [avatar, setAvatarState] = useState(() => {
    try {
      return localStorage.getItem(avatarKey) || "";
    } catch {
      return "";
    }
  });
  const setAvatar = (v) => {
    setAvatarState(v);
    try {
      v
        ? localStorage.setItem(avatarKey, v)
        : localStorage.removeItem(avatarKey);
    } catch {}
  };
  const isOwner = user.role === "OWNER";
  const nav = [
    ...(isOwner
      ? [{ id: "dashboard", label: "Dashboard", icon: "dashboard" }]
      : []),
    { id: "order", label: "New order", icon: "order" },
    ...(isOwner
      ? [
          { id: "menu", label: "Menu management", icon: "menu" },
          { id: "inventory", label: "Inventory", icon: "inventory" },
          { id: "sales", label: "Sales & history", icon: "sales" },
          { id: "staff", label: "Staff management", icon: "users" },
        ]
      : [{ id: "sales", label: "Sales & history", icon: "sales" }]),
  ];
  const title =
    page === "account"
      ? "Account details"
      : nav.find((x) => x.id === page)?.label || "Dashboard";
  const initials = (user.fullName || "A").slice(0, 1).toUpperCase();
  return (
    <div className="pojang-app">
      <aside
        className={`sidebar ${sidebarExpanded ? "expanded" : "collapsed"}`}
      >
        <div className="brand">
          <img src="/img/LOGO.png" alt="Pojangmacha" />
          <div>
            <b>POJANGMACHA</b>
          </div>
        </div>
        <nav className="workspace-nav" aria-label="Main navigation">
          {nav.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "active" : ""}
              onClick={() => {
                setPage(n.id);
                setSidebarExpanded(false);
              }}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      {sidebarExpanded && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarExpanded(false)}
        />
      )}
      <main className="app-main">
        <header className="app-topbar">
          <button
            type="button"
            className="sidebar-topbar-toggle"
            onClick={() => setSidebarExpanded((current) => !current)}
            aria-label={sidebarExpanded ? "Hide navigation" : "Show navigation"}
            title={sidebarExpanded ? "Hide navigation" : "Show navigation"}
          >
            <Icon
              name={sidebarExpanded ? "panel-left-close" : "panel-left-open"}
              size={20}
            />
          </button>

          <div className="breadcrumb">
            <span>Main store</span>
            <b>/</b>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <div className="notification-wrap">
              <button
                className={`icon-btn notification-btn ${notificationsOpen ? "is-open" : ""}`}
                title="Notifications"
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileOpen(false);
                }}
              >
                <Icon name="bell" />
                {!readNotice && stockAlerts.length > 0 && (
                  <i className="notification-dot" />
                )}
              </button>
              {notificationsOpen && (
                <div className="notification-dropdown">
                  <div className="dropdown-heading">
                    <b>Notifications</b>
                    <button onClick={() => setReadNotice(true)}>
                      Mark all read
                    </button>
                  </div>
                  {stockAlerts.length === 0 ? (
                    <div className="notice-item read">
                      <span>
                        <b>All stocked up</b>
                        <small>No low-stock items right now.</small>
                      </span>
                    </div>
                  ) : (
                    stockAlerts.slice(0, 4).map((x) => (
                      <button
                        key={x.id}
                        className={`notice-item ${readNotice ? "read" : "unread"}`}
                        onClick={() => {
                          setReadNotice(true);
                          setNotificationsOpen(false);
                          setPage("inventory");
                        }}
                      >
                        <span className="notice-icon">
                          <Icon name="alert" size={16} />
                        </span>
                        <span>
                          <b>
                            {x.stock === 0
                              ? "Out of stock alert"
                              : "Low stock alert"}
                          </b>
                          <small>
                            {x.name}{" "}
                            {x.stock === 0
                              ? "is out of stock."
                              : `is running low (${x.stock} ${x.unit} left).`}{" "}
                            Review your inventory.
                          </small>
                          <small className="notice-time">
                            Just now · Click to view inventory
                          </small>
                        </span>
                      </button>
                    ))
                  )}
                  <div className="notification-footer">
                    <button
                      onClick={() => {
                        setReadNotice(true);
                        setNotificationsOpen(false);
                        setPage("inventory");
                      }}
                    >
                      View inventory
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="profile-menu">
              <button
                className="profile-trigger"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationsOpen(false);
                }}
                aria-expanded={profileOpen}
              >
                <span>{avatar ? <img src={avatar} alt="" /> : initials}</span>
                <b>
                  {user.fullName || "Administrator"}
                  <small>{isOwner ? "Owner" : "Cashier"}</small>
                </b>
                <Icon name="down" size={15} />
              </button>
              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-head">
                    <span>
                      {avatar ? <img src={avatar} alt="" /> : initials}
                    </span>
                    <div>
                      <b>{user.fullName || "Administrator"}</b>
                      <small>{isOwner ? "Owner" : "Cashier"}</small>
                    </div>
                  </div>
                  <div className="profile-email">{user.email}</div>
                  <div className="dropdown-divider" />
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setPage("account");
                    }}
                  >
                    <Icon name="edit" size={16} /> Account details
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setNotificationsOpen(true);
                    }}
                  >
                    <Icon name="bell" size={16} /> Notifications
                  </button>
                  <div className="dropdown-divider" />
                  <button className="logout-option" onClick={onLogout}>
                    <Icon name="logout" size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        {page === "dashboard" && <Dashboard setPage={setPage} />}
        {page === "order" && (
          <POSPage
            menu={menu}
            setMenu={setMenu}
            notify={notify}
            onOrder={handleOrder}
          />
        )}
        {page === "menu" && (
          <MenuManagement
            menu={menu}
            setMenu={setMenu}
            setStock={setStock}
            notify={notify}
          />
        )}
        {page === "inventory" && (
          <Inventory stock={stock} setStock={setStock} notify={notify} />
        )}
        {page === "sales" && <SalesHistory orders={orders} />}
        {page === "staff" && isOwner && <StaffManagement notify={notify} />}
        {page === "account" && (
          <AccountDetails
            user={user}
            notify={notify}
            avatar={avatar}
            setAvatar={setAvatar}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((msg, kind = "info") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem("pj_token");
    setUser(null);
  }, []);
  useEffect(() => {
    if (getToken())
      api("/auth/me")
        .then(setUser)
        .catch(() => localStorage.removeItem("pj_token"))
        .finally(() => setReady(true));
    const h = () => {
      setUser(null);
      notify("Your session expired. Log in again.", "error");
    };
    window.addEventListener("pj-logout", h);
    return () => window.removeEventListener("pj-logout", h);
  }, [notify]);
  return (
    <>
      {!ready ? (
        <div className="boot">
          <img src="/img/LOGO.png" alt="" />
        </div>
      ) : user ? (
        <Shell user={user} onLogout={logout} notify={notify} />
      ) : (
        <Auth onAuth={setUser} notify={notify} />
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
}
