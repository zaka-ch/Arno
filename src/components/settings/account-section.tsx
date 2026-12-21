"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { saveProfile } from "@/app/actions/profile";
import { fieldLabel, ProfileFields } from "@/components/profile/profile-fields";
import { Button } from "@/components/ui/button";
import {
  GENDER_LABELS,
  toDraft,
  type Profile,
  type ProfileDraft,
  type ProfileField,
} from "@/lib/profile";

const FIELDS: ProfileField[] = [
  "full_name",
  "age",
  "gender",
  "current_weight",
  "height",
  "fitness_goal",
  "gym_experience",
  "preferred_split",
];

interface AccountSectionProps {
  profile: Profile | null;
  email: string;
}

export function AccountSection({ profile, email }: AccountSectionProps) {
  /** Null while the profile is only being viewed. */
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [isSaving, startSaving] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    startSaving(async () => {
      const error = await saveProfile(draft);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success("Profile saved.");
      setDraft(null);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Account</h2>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
        {draft ? (
          <div className="flex gap-2">
            <Button
              key="cancel"
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
            <Button key="save" type="submit" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save"}
            </Button>
          </div>
        ) : (
          <Button key="edit" type="button" onClick={() => setDraft(toDraft(profile))}>
            Edit profile
          </Button>
        )}
      </div>

      <div className="grid gap-5 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2">
        {draft ? (
          <ProfileFields
            fields={FIELDS}
            draft={draft}
            disabled={isSaving}
            onChange={(field, value) => setDraft({ ...draft, [field]: value })}
          />
        ) : (
          FIELDS.map((field) => (
            <div key={field}>
              <p className="text-xs text-muted-foreground">{fieldLabel(field)}</p>
              <p className="mt-1 text-sm font-medium">{displayValue(profile, field)}</p>
            </div>
          ))
        )}
      </div>
    </form>
  );
}

function displayValue(profile: Profile | null, field: ProfileField) {
  if (field === "gender" && profile?.gender) return GENDER_LABELS[profile.gender];
  return profile?.[field] || "Not set";
}
