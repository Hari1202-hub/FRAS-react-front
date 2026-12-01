import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import EditEmployeeModal from "../src/components/employees/EditEmployeeModal";
import EmployeeEditAction from "../src/components/employees/EmployeeEditAction";

vi.mock("../src/app.js", () => ({ BASEURL: "https://example.test/api/", TOKEN: () => "test-token" }));
vi.mock("../src/app", () => ({ BASEURL: "https://example.test/api/", TOKEN: () => "test-token" }));
vi.mock("axios", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), isAxiosError: (e: any) => Boolean(e?.isAxiosError) },
}));
const superAdmin = vi.hoisted(() => ({ value: true as boolean | null }));
vi.mock("@/hooks/use-super-admin", () => ({ useIsSuperAdmin: () => superAdmin.value }));

const employee = {
  id: 7, guid: "g-7", name: "Min Bahadur", email: "min@tanseeq.ae", mobile: null,
  entity_id: 20, category_code: "LA1", classification_code: "HEL", isactive: true, unique_id: "26984",
  user: { emp_id: "26984" }, roles: [{ rolename: "Timekeeper" }], face_enrolled: null,
  entities: { entityname: "Proscape" }, categories: { description: "Labour" }, classifications: { description: "Helper" },
};

beforeEach(() => {
  vi.clearAllMocks();
  superAdmin.value = true;
  vi.mocked(axios.post).mockImplementation(async (url: string) => {
    if (url.endsWith("entities")) return { data: { data: [{ id: 20, entityname: "Proscape" }, { id: 21, entityname: "Timbertech" }] } };
    if (url.endsWith("categories")) return { data: { data: [{ code: "LA1", description: "Labour" }] } };
    if (url.endsWith("classifications")) return { data: { data: [{ code: "HEL", description: "Helper" }] } };
    return { data: { data: [] } };
  });
});
afterEach(cleanup);

const renderModal = (props: Partial<Parameters<typeof EditEmployeeModal>[0]> = {}) => {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  render(<EditEmployeeModal employee={employee} isOpen onClose={onClose} onSaved={onSaved} {...props} />);
  return { onSaved, onClose };
};

describe("Edit Employee dialog", () => {
  it("prefills the record, keeps the employee ID read-only and saves the edited fields", async () => {
    vi.mocked(axios.put).mockResolvedValue({ data: { success: true, data: { ...employee, name: "Min Bahadur K", mobile: 971501234567 } } });
    const { onSaved, onClose } = renderModal();

    const id = screen.getByLabelText("Employee ID") as HTMLInputElement;
    expect(id.value).toBe("26984");
    expect(id.readOnly).toBe(true);
    const name = screen.getByLabelText("Name") as HTMLInputElement;
    expect(name.value).toBe("Min Bahadur");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("min@tanseeq.ae");

    await userEvent.clear(name);
    await userEvent.type(name, "Min Bahadur K");
    await userEvent.type(screen.getByLabelText("Contact Number"), "+971 50-123 4567");
    await userEvent.selectOptions(screen.getByLabelText("Status"), "inactive");
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(axios.put).toHaveBeenCalledTimes(1));
    const [url, body, config] = vi.mocked(axios.put).mock.calls[0];
    expect(url).toBe("https://example.test/api/v2/staff/g-7");
    expect(body).toEqual({
      name: "Min Bahadur K", email: "min@tanseeq.ae", mobile: "+971 50-123 4567",
      entity_id: 20, category_code: "LA1", classification_code: "HEL", isactive: false,
    });
    expect(config).toEqual({ headers: { Authorization: "Bearer test-token" } });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ name: "Min Bahadur K" })));
    expect(onClose).toHaveBeenCalled();
  });

  it("blocks saving with field messages when the input is invalid", async () => {
    renderModal();

    await userEvent.clear(screen.getByLabelText("Name"));
    await userEvent.clear(screen.getByLabelText("Email"));
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.type(screen.getByLabelText("Contact Number"), "12ab");
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("Enter the employee's name.")).toBeTruthy();
    expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
    expect(screen.getByText(/Use digits only/)).toBeTruthy();
    expect(axios.put).not.toHaveBeenCalled();
  });

  it("shows the server's field errors and keeps the dialog open", async () => {
    vi.mocked(axios.put).mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { success: false, message: "Validation failed.", errors: { email: ["This email is already used by another employee."] } } },
    });
    const { onSaved, onClose } = renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("This email is already used by another employee.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Please fix the highlighted fields.");
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Employee table Edit action", () => {
  it("is shown to the super admin, opens the dialog and reloads the table after saving", async () => {
    vi.mocked(axios.put).mockResolvedValue({ data: { success: true, data: employee } });
    const onSaved = vi.fn();
    render(<EmployeeEditAction employee={employee} onSaved={onSaved} />);

    await userEvent.click(screen.getByRole("button", { name: "Edit Min Bahadur" }));
    expect(await screen.findByText("Edit Employee")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText("Edit Employee")).toBeNull());
  });

  it("is hidden from other logins", () => {
    superAdmin.value = false;
    render(<EmployeeEditAction employee={employee} onSaved={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Edit/ })).toBeNull();
  });
});
