"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { saveProfile } from "@/app/actions/profile";
import { ArnoLogo } from "@/components/arno-logo";
import { Button } from "@/components/ui/button";
import { findProfileError, toDraft, type Profile, type ProfileField } from "@/lib/profile";
import { cn } from "@/lib/utils";

import { ProfileFields } from "./profile-fields";

const STEPS: { title: string; fields: ProfileField[] }[] = [
  { title: "About you", fields: ["full_name", "age", "gender"] },
  { title: "Your body", fields: ["current_weight", "height"] },
  { title: "Your training", fields: ["fitness_goal", "gym_experience", "preferred_split"] },
];

export function OnboardingForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => toDraft(profile));
  const [isSaving, startSaving] = useTransition();
  const isLastStep = step === STEPS.length - 1;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const error = findProfileError(draft, STEPS[step].fields);
    if (error) {
      toast.error(error);
      return;
    }
    if (!isLastStep) {
      setStep(step + 1);
      return;
    }
    startSaving(async () => {
      const saveError = await saveProfile(draft);
      if (saveError) toast.error(saveError);
      else router.push("/chat");
    });
  }

  return (
    <div className="w-full max-w-lg">
      <ArnoLogo className="size-10" />
      <h1 className="mt-6 text-3xl font-semibold">Tell Arno about you</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Your plans and calorie targets are worked out from these answers.
      </p>

      <ol className="mb-8 flex gap-2">
        {STEPS.map(({ title }, index) => (
          <li
            key={title}
            aria-current={index === step ? "step" : undefined}
            className={cn(
              "flex-1 border-t-4 pt-2 text-sm",
              index <= step ? "border-primary" : "border-muted",
              index === step ? "font-medium" : "text-muted-foreground",
            )}
          >
            {title}
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <ProfileFields
          fields={STEPS[step].fields}
          draft={draft}
          disabled={isSaving}
          onChange={(field, value) => setDraft({ ...draft, [field]: value })}
        />
        <div className="flex gap-3 pt-4">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={isSaving}
              onClick={() => setStep(step - 1)}
            >
              <ChevronLeft /> Back
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={isSaving}>
            {isLastStep ? (
              isSaving ? (
                "Saving…"
              ) : (
                "Start training"
              )
            ) : (
              <>
                Continue <ChevronRight />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
