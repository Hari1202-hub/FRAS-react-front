import { useState } from "react";
import { Pencil } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsSuperAdmin } from "@/hooks/use-super-admin";
import EditEmployeeModal from "@/components/employees/EditEmployeeModal";

interface Props {
  employee: any;
  /** Called after a successful save, e.g. to reload the table. */
  onSaved: () => void;
}

/** Edit action for an employee table row. Rendered only for the super admin. */
export default function EmployeeEditAction({ employee, onSaved }: Props) {
  const isSuperAdmin = useIsSuperAdmin();
  const [open, setOpen] = useState(false);

  if (isSuperAdmin !== true) return null;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="text-amber-600 hover:text-amber-800 p-1"
              aria-label={`Edit ${employee?.name ?? "employee"}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent><p>Edit Employee</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
      {open && (
        <EditEmployeeModal
          employee={employee}
          isOpen={open}
          onClose={() => setOpen(false)}
          onSaved={() => onSaved()}
        />
      )}
    </>
  );
}
