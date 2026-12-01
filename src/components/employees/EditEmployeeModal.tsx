import { useEffect, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { toast } from "@/components/ui/use-toast";
import { BASEURL, TOKEN } from "../../app.js";

interface MasterValue { code: string; description: string }
interface Entity { id: string | number; entityname: string }

interface Props {
  employee: any | null;
  isOpen: boolean;
  onClose: () => void;
  /** Receives the saved staff record returned by the server. */
  onSaved: (updated: any) => void;
}

type FieldErrors = Partial<Record<"name" | "email" | "mobile" | "entity_id" | "category_code" | "classification_code" | "isactive", string>>;

const authHeaders = () => ({ Authorization: `Bearer ${TOKEN()}` });

export default function EditEmployeeModal({ employee, isOpen, onClose, onSaved }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [entityId, setEntityId] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [classificationCode, setClassificationCode] = useState("");
  const [active, setActive] = useState(true);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [categories, setCategories] = useState<MasterValue[]>([]);
  const [classifications, setClassifications] = useState<MasterValue[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    if (!isOpen || !employee) return;
    setName(employee.name ?? "");
    setEmail(employee.email ?? "");
    setMobile(employee.mobile ? String(employee.mobile) : "");
    setEntityId(employee.entity_id != null ? String(employee.entity_id) : "");
    setCategoryCode(employee.category_code ?? "");
    setClassificationCode(employee.classification_code ?? "");
    setActive(employee.isactive === true);
    setFieldErrors({});
    setError("");

    const post = (path: string) => axios.post(`${BASEURL}${path}`, {}, { headers: authHeaders() }).then(r => r.data?.data ?? []);
    Promise.all([post("entities"), post("categories"), post("classifications")])
      .then(([e, c, k]) => { setEntities(e); setCategories(c); setClassifications(k); })
      .catch(() => setError("Could not load entities, categories or classifications. Close and try again."));
  }, [isOpen, employee]);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = "Enter the employee's name.";
    else if (name.trim().length > 100) errors.name = "Name can be up to 100 characters.";
    if (!email.trim()) errors.email = "Enter an email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address.";
    if (mobile.trim() && !/^\+?[0-9][0-9 \-]{4,19}$/.test(mobile.trim())) errors.mobile = "Use digits only (spaces, dashes and a leading + are fine).";
    if (!entityId) errors.entity_id = "Choose an entity.";
    if (!categoryCode) errors.category_code = "Choose a category.";
    if (!classificationCode) errors.classification_code = "Choose a classification.";
    return errors;
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!employee || submitting.current) return;
    const errors = validate();
    setFieldErrors(errors);
    setError("");
    if (Object.keys(errors).length) return;

    submitting.current = true;
    setSaving(true);
    try {
      const response = await axios.put(
        `${BASEURL}v2/staff/${encodeURIComponent(employee.guid)}`,
        {
          name: name.trim(),
          email: email.trim(),
          mobile: mobile.trim() || null,
          entity_id: Number(entityId),
          category_code: categoryCode,
          classification_code: classificationCode,
          isactive: active,
        },
        { headers: authHeaders() },
      );
      if (response.data?.success === false) {
        throw new Error(response.data.message || "Could not update the employee.");
      }
      toast({ title: "Employee updated", description: `${name.trim()}'s record has been saved.` });
      onSaved(response.data?.data);
      onClose();
    } catch (cause: unknown) {
      if (axios.isAxiosError(cause)) {
        const data = cause.response?.data;
        if (data?.errors) {
          const mapped: FieldErrors = {};
          Object.entries(data.errors as Record<string, string[]>).forEach(([key, messages]) => {
            mapped[key as keyof FieldErrors] = Array.isArray(messages) ? messages[0] : String(messages);
          });
          setFieldErrors(mapped);
        }
        setError(data?.errors ? "Please fix the highlighted fields." : data?.message || "Could not update the employee. Please try again.");
      } else {
        setError(cause instanceof Error ? cause.message : "Could not update the employee.");
      }
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  if (!employee) return null;

  const entityOptions = entities.map(e => ({ value: String(e.id), label: e.entityname }));
  const categoryOptions = categories.map(c => ({ value: c.code, label: c.description }));
  const classificationOptions = classifications.map(c => ({ value: c.code, label: c.description }));
  const fieldError = (key: keyof FieldErrors) =>
    fieldErrors[key] ? <p className="text-xs text-destructive">{fieldErrors[key]}</p> : null;

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open && !submitting.current) onClose(); }}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
          <DialogDescription>Update this employee's details. The Employee ID can't be changed.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4" noValidate>
          <fieldset disabled={saving} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-employee-id">Employee ID</Label>
              <Input id="edit-employee-id" value={employee.user?.emp_id ?? employee.unique_id ?? ""} readOnly className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-employee-name">Name</Label>
              <Input id="edit-employee-name" value={name} onChange={e => setName(e.target.value)} maxLength={100} aria-invalid={!!fieldErrors.name} />
              {fieldError("name")}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-employee-email">Email</Label>
                <Input id="edit-employee-email" type="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!fieldErrors.email} />
                {fieldError("email")}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-employee-mobile">Contact Number</Label>
                <Input id="edit-employee-mobile" type="tel" inputMode="tel" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="Optional" aria-invalid={!!fieldErrors.mobile} />
                {fieldError("mobile")}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Entity</Label>
              <SearchableSelect options={entityOptions} value={entityId} onChange={setEntityId} placeholder="Choose an entity" searchPlaceholder="Search entities…" emptyText="No entity found." disabled={saving} />
              {fieldError("entity_id")}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Category</Label>
                <SearchableSelect options={categoryOptions} value={categoryCode} onChange={setCategoryCode} placeholder="Choose a category" searchPlaceholder="Search categories…" emptyText="No category found." disabled={saving} />
                {fieldError("category_code")}
              </div>
              <div className="space-y-2">
                <Label>Classification</Label>
                <SearchableSelect options={classificationOptions} value={classificationCode} onChange={setClassificationCode} placeholder="Choose a classification" searchPlaceholder="Search classifications…" emptyText="No classification found." disabled={saving} />
                {fieldError("classification_code")}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-employee-status">Status</Label>
              <select id="edit-employee-status" value={active ? "active" : "inactive"} onChange={e => setActive(e.target.value === "active")} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-proscape text-white">{saving ? "Saving…" : "Save Changes"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
