import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api";

function StaffActionIcon({ name }) {
  const paths = {
    edit: (
      <>
        <path d="m4 16-.8 4.8L8 20l11-11-4-4L4 16Z" />
        <path d="m13.5 6.5 4 4" />
      </>
    ),
    key: (
      <>
        <circle cx="8" cy="15" r="5" />
        <path d="m11.5 11.5 8-8 2 2-2 2 2 2-3 3-2-2-3 3" />
      </>
    ),
    "user-x": (
      <>
        <circle cx="10" cy="7" r="4" />
        <path d="M3 21v-2a7 7 0 0 1 11.5-5.4" />
        <path d="m17 17 5 5m0-5-5 5" />
      </>
    ),
    "user-check": (
      <>
        <circle cx="10" cy="7" r="4" />
        <path d="M3 21v-2a7 7 0 0 1 11.5-5.4" />
        <path d="m16 19 2 2 4-4" />
      </>
    ),
  };

  return (
    <svg
      className="staff-action-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function StaffPasswordField({
  value,
  onChange,
  placeholder,
  autoComplete = "new-password",
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="staff-password-control">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={8}
        maxLength={128}
        required
      />

      <button
        type="button"
        className="staff-password-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {visible ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
              <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 8.3 4.5 9 7-.3 1.1-1.1 2.4-2.3 3.5" />
              <path d="M6.2 6.2C3.9 7.7 2.4 10 2 12c.7 2.5 4 7 10 7 1.2 0 2.3-.2 3.3-.6" />
            </>
          ) : (
            <>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}

const emptyForm = {
  fullName: "",
  email: "",
  password: "",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export default function StaffManagement({ notify }) {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const loadStaff = useCallback(async () => {
    setLoading(true);

    try {
      const rows = await api("/auth/users");
      setStaff(Array.isArray(rows) ? rows : []);
    } catch (error) {
      notify(error.message || "Unable to load staff accounts.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setConfirmPassword("");
    setModal("create");
  };

  const openEdit = (person) => {
    setSelected(person);
    setForm({
      fullName: person.fullName || "",
      email: person.email || "",
      password: "",
    });
    setConfirmPassword("");
    setModal("edit");
  };

  const openPassword = (person) => {
    setSelected(person);
    setPassword("");
    setConfirmPassword("");
    setModal("password");
  };

  const closeModal = () => {
    setModal("");
    setSelected(null);
    setForm(emptyForm);
    setPassword("");
    setConfirmPassword("");
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const saveStaff = async (event) => {
    event.preventDefault();

    if (form.fullName.trim().length < 2) {
      notify("Name must contain at least 2 characters.", "error");
      return;
    }

    if (form.fullName.trim().length > 120) {
      notify("Name cannot exceed 120 characters.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      notify("Enter a valid email address.", "error");
      return;
    }

    if (
      modal === "create" &&
      (form.password.length < 8 || form.password.length > 128)
    ) {
      notify("Password must be between 8 and 128 characters.", "error");
      return;
    }

    if (modal === "create" && form.password !== confirmPassword) {
      notify("Passwords do not match.", "error");
      return;
    }

    setSaving(true);

    try {
      if (modal === "create") {
        await api("/auth/users", {
          method: "POST",
          body: {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            password: form.password,
          },
        });

        notify("Staff account created successfully.", "success");
      } else {
        await api(`/auth/users/${selected.id}`, {
          method: "PATCH",
          body: {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
          },
        });

        notify("Staff details updated successfully.", "success");
      }

      closeModal();
      await loadStaff();
    } catch (error) {
      notify(error.message || "Unable to save staff account.", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = (person) => {
    setSelected(person);
    setModal("status");
  };

  const confirmStatusChange = async () => {
    if (!selected) return;

    const nextStatus = !selected.isActive;

    setSaving(true);

    try {
      const updated = await api(`/auth/users/${selected.id}/status`, {
        method: "PATCH",
        body: { isActive: nextStatus },
      });

      setStaff((current) =>
        current.map((item) =>
          String(item.id) === String(updated.id) ? updated : item,
        ),
      );

      notify(
        nextStatus ? "Staff account activated." : "Staff account deactivated.",
        "success",
      );

      closeModal();
    } catch (error) {
      notify(error.message || "Unable to update account status.", "error");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();

    if (password.length < 8 || password.length > 128) {
      notify("Password must be between 8 and 128 characters.", "error");
      return;
    }

    if (password !== confirmPassword) {
      notify("Passwords do not match.", "error");
      return;
    }

    setSaving(true);

    try {
      await api(`/auth/users/${selected.id}/password`, {
        method: "PATCH",
        body: { password },
      });

      notify("Staff password reset successfully.", "success");
      closeModal();
    } catch (error) {
      notify(error.message || "Unable to reset password.", "error");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = staff.filter((person) => person.isActive).length;
  const inactiveCount = staff.length - activeCount;

  return (
    <div className="page-content staff-page">
      <div className="page-title">
        <div>
          <h1>Staff management</h1>
          <p>Manage staff accounts and access to your POS system.</p>
        </div>

        <button className="primary-btn" onClick={openCreate}>
          <span>+</span> Add staff
        </button>
      </div>

      <div className="staff-summary">
        <div className="panel staff-summary-card">
          <span>Total staff</span>
          <strong>{staff.length}</strong>
        </div>

        <div className="panel staff-summary-card">
          <span>Active accounts</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="panel staff-summary-card">
          <span>Inactive accounts</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <section className="panel staff-list-panel">
        <div className="panel-head">
          <div>
            <h2>Staff accounts</h2>
            <p>
              Only staff accounts are listed here. Owner accounts are separate.
            </p>
          </div>

          <button
            className="secondary-btn"
            onClick={loadStaff}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Loading staff accounts...</div>
        ) : staff.length === 0 ? (
          <div className="empty-state">
            <h3>No staff accounts yet</h3>
            <p>Create a staff account to give an employee access to the POS.</p>
            <button className="primary-btn" onClick={openCreate}>
              Add first staff account
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="staff-table">
              <thead>
                <tr>
                  <th>Staff member</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Date created</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {staff.map((person) => (
                  <tr key={person.id}>
                    <td>
                      <strong>{person.fullName}</strong>
                    </td>
                    <td>{person.email}</td>
                    <td>Staff</td>
                    <td>
                      <span
                        className={`staff-status ${
                          person.isActive ? "active" : "inactive"
                        }`}
                      >
                        {person.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatDate(person.createdAt)}</td>
                    <td>
                      <div className="staff-actions">
                        <button
                          type="button"
                          className="table-action staff-action-button"
                          onClick={() => openEdit(person)}
                          title="Edit staff details"
                        >
                          <StaffActionIcon name="edit" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className="table-action staff-action-button"
                          onClick={() => openPassword(person)}
                          title="Reset staff password"
                        >
                          <StaffActionIcon name="key" />
                          <span>Reset password</span>
                        </button>

                        <button
                          type="button"
                          className={`table-action staff-action-button ${
                            person.isActive ? "danger-action" : ""
                          }`}
                          onClick={() => toggleStatus(person)}
                          title={
                            person.isActive
                              ? "Deactivate staff account"
                              : "Activate staff account"
                          }
                        >
                          <StaffActionIcon
                            name={person.isActive ? "user-x" : "user-check"}
                          />
                          <span>
                            {person.isActive ? "Deactivate" : "Activate"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && modal !== "status" && (
        <div className="modal-backdrop staff-modal-backdrop">
          <section
            className="panel staff-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-modal-title"
          >
            <div className="panel-head">
              <div>
                <h2 id="staff-modal-title">
                  {modal === "create"
                    ? "Create staff account"
                    : modal === "edit"
                      ? "Edit staff details"
                      : "Reset staff password"}
                </h2>
                <p>
                  {modal === "password"
                    ? `Set a new password for ${selected?.fullName}.`
                    : "Complete the information below."}
                </p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {modal === "password" ? (
              <form onSubmit={savePassword}>
                <label className="staff-field">
                  New password
                  <StaffPasswordField
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter new password"
                  />
                  <small>Use at least 8 characters.</small>
                </label>

                <label className="staff-field">
                  Confirm new password
                  <StaffPasswordField
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter new password"
                  />
                </label>

                <div className="staff-modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Reset password"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={saveStaff}>
                <label className="staff-field">
                  Full name
                  <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleFormChange}
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    required
                    placeholder="Enter full name"
                  />
                </label>

                <label className="staff-field">
                  Email address
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleFormChange}
                    autoComplete="email"
                    required
                    placeholder="Enter email address"
                  />
                </label>

                {modal === "create" && (
                  <>
                    <label className="staff-field">
                      Initial password
                      <StaffPasswordField
                        value={form.password}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            password: event.target.value,
                          }))
                        }
                        placeholder="At least 8 characters"
                      />
                      <small>
                        The staff member can use this password to log in.
                      </small>
                    </label>

                    <label className="staff-field">
                      Confirm password
                      <StaffPasswordField
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        placeholder="Re-enter password"
                      />
                    </label>
                  </>
                )}

                <div className="staff-modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : modal === "create"
                        ? "Create account"
                        : "Save changes"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {modal === "status" && selected && (
        <div className="modal-backdrop staff-modal-backdrop">
          <section
            className="panel staff-modal staff-status-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-status-title"
          >
            <div className="staff-modal-heading">
              <div>
                <h2 id="staff-status-title">
                  {selected.isActive
                    ? "Deactivate staff account"
                    : "Activate staff account"}
                </h2>
                <p>
                  {selected.isActive
                    ? `Are you sure you want to deactivate ${selected.fullName}'s account? They will no longer be able to log in.`
                    : `Are you sure you want to activate ${selected.fullName}'s account?`}
                </p>
              </div>

              <button
                type="button"
                className="staff-modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="staff-modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className={selected.isActive ? "danger-btn" : "primary-btn"}
                onClick={confirmStatusChange}
                disabled={saving}
              >
                {saving
                  ? "Please wait..."
                  : selected.isActive
                    ? "Deactivate account"
                    : "Activate account"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
