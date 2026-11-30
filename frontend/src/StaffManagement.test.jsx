import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import StaffManagement from "./StaffManagement";
import { api } from "./api";

vi.mock("./api", () => ({
  api: vi.fn(),
}));

describe("Staff Management", () => {
  const notify = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // F-T1: Display staff records
  it("F-T1: displays staff accounts returned by the API", async () => {
    api.mockResolvedValueOnce([
      {
        id: 1,
        fullName: "Test Staff",
        email: "staff@example.com",
        isActive: true,
        createdAt: "2026-11-30T10:00:00.000Z",
      },
    ]);

    render(<StaffManagement notify={notify} />);

    expect(await screen.findByText("Test Staff")).toBeInTheDocument();
    expect(screen.getByText("staff@example.com")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();

    expect(api).toHaveBeenCalledWith("/auth/users");
  });

  // F-T2: Open the create staff form
  it("F-T2: opens the create staff account form", async () => {
    api.mockResolvedValueOnce([]);

    render(<StaffManagement notify={notify} />);

    expect(
      await screen.findByText("No staff accounts yet")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Add first staff account/i })
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Create staff account" })
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("Enter full name")
    ).toBeInTheDocument();
  });

  // F-T3: Display the empty state
  it("F-T3: displays an empty state when there are no staff accounts", async () => {
    api.mockResolvedValueOnce([]);

    render(<StaffManagement notify={notify} />);

    expect(
      await screen.findByText("No staff accounts yet")
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Create a staff account to give an employee access to the POS."
      )
    ).toBeInTheDocument();
  });
});
