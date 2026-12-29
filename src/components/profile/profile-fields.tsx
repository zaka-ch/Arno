import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  FITNESS_GOALS,
  GENDER_LABELS,
  GENDERS,
  GYM_LEVELS,
  SPLITS,
  type ProfileDraft,
  type ProfileField,
} from "@/lib/profile";

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

type FieldConfig = { label: string } & (
  | { options: { value: string; label: string }[] }
  | { type: "text" | "number"; placeholder: string; step?: string }
);

const FIELDS: Record<ProfileField, FieldConfig> = {
  full_name: { label: "Full name", type: "text", placeholder: "Your name" },
  age: { label: "Age", type: "number", placeholder: "25" },
  current_weight: { label: "Weight (kg)", type: "number", placeholder: "75", step: "0.1" },
  height: { label: "Height (cm)", type: "number", placeholder: "178", step: "0.1" },
  gender: {
    label: "Gender",
    options: GENDERS.map((value) => ({ value, label: GENDER_LABELS[value] })),
  },
  fitness_goal: { label: "Goal", options: toOptions(FITNESS_GOALS) },
  gym_experience: { label: "Experience", options: toOptions(GYM_LEVELS) },
  preferred_split: { label: "Training split", options: toOptions(SPLITS) },
};

export const fieldLabel = (field: ProfileField) => FIELDS[field].label;

interface ProfileFieldsProps {
  fields: ProfileField[];
  draft: ProfileDraft;
  onChange: (field: ProfileField, value: string) => void;
  disabled?: boolean;
}

/** The profile inputs, used by both onboarding and settings. */
export function ProfileFields({ fields, draft, onChange, disabled }: ProfileFieldsProps) {
  return fields.map((field) => {
    const { label, ...config } = FIELDS[field];
    const shared = {
      id: field,
      value: draft[field],
      disabled,
      onChange: (event: { target: { value: string } }) => onChange(field, event.target.value),
    };
    return (
      <div key={field} className="space-y-2">
        <Label htmlFor={field}>{label}</Label>
        {"options" in config ? (
          <Select {...shared} options={config.options} />
        ) : (
          <Input {...shared} {...config} />
        )}
      </div>
    );
  });
}
