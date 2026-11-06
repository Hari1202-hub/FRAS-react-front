import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import axios from "axios";
import Profile from "../src/Component_Dashboard/pages/Profile";

vi.mock("../src/app.js", () => ({ BASEURL: "https://example.test/api/", TOKEN: () => "test-token" }));
vi.mock("../src/app", () => ({ BASEURL: "https://example.test/api/", TOKEN: () => "test-token" }));
vi.mock("axios", () => ({ default: { get: vi.fn(), post: vi.fn(), isAxiosError: () => false } }));

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("profile page", () => {
  it("shows a skeleton while loading", () => {
    vi.mocked(axios.get).mockReturnValue(new Promise(() => {}));
    render(<Profile />);
    expect(screen.getByRole("status", { name: "Loading profile" })).toBeTruthy();
  });

  it("loads the super admin profile (no employee record) from v2/auth/me", async () => {
    vi.mocked(axios.get).mockResolvedValue({
      data: {
        data: {
          id: null, name: "Super Admin", email: "admin@example.test", emp_id: "ADMIN", is_admin: true,
          image: null, entities: null, classifications: null, categories: null,
          roles: [{ rolename: "Super Admin" }],
        },
      },
    });
    render(<Profile />);
    expect((await screen.findAllByText("Super Admin")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("ADMIN").length).toBeGreaterThan(0);
    expect(screen.queryByText("Edit Profile")).toBeNull();
    expect(screen.getByText("Change Password")).toBeTruthy();
    expect(vi.mocked(axios.get).mock.calls[0][0]).toBe("https://example.test/api/v2/auth/me");
  });

  it("shows an employee profile with roles as an array", async () => {
    vi.mocked(axios.get).mockResolvedValue({
      data: {
        data: {
          id: 1, name: "Ali Khan", email: "ali@example.test", mobile: "0501234567",
          user: { emp_id: "E10" },
          roles: [{ rolename: "Timekeeper" }, { rolename: "Supervisor" }],
          entities: { guid: "e", entityname: "Acme LLC" },
          classifications: { guid: "c", description: "HELPER" },
          categories: { guid: "k", description: "Labour" },
        },
      },
    });
    render(<Profile />);
    expect((await screen.findAllByText("Ali Khan")).length).toBeGreaterThan(0);
    expect(screen.getByText("Timekeeper, Supervisor")).toBeTruthy();
    expect(screen.getByText("Acme LLC")).toBeTruthy();
    expect(screen.getByText("Edit Profile")).toBeTruthy();
  });

  it("shows a retry state instead of loading forever when the request fails", async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error("network"));
    render(<Profile />);
    expect(await screen.findByText("Couldn't load your profile.")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });
});
