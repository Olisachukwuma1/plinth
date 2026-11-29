import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FormFieldProps {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  errors?: string[];
  hint?: string;
}

export function FormField({ name, label, type = "text", autoComplete, defaultValue, errors, hint }: FormFieldProps) {
  const errorId = `${name}-error`;
  const hasError = !!errors?.length;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
      />
      {hint && !hasError && <p className="text-muted-foreground text-xs">{hint}</p>}
      {hasError && (
        <p id={errorId} className="text-destructive text-sm">
          {errors[0]}
        </p>
      )}
    </div>
  );
}
