"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import type { SavedWorkout } from "@/lib/data";

import { Markdown } from "./markdown";

interface WorkoutDialogProps {
  workout: SavedWorkout;
  onClose: () => void;
  onDelete: () => void;
}

export function WorkoutDialog({ workout, onClose, onDelete }: WorkoutDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => dialogRef.current?.showModal(), []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={workout.name}
      className="m-auto w-[min(42rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-6 text-card-foreground backdrop:bg-black/70"
    >
      <h2 className="text-lg font-semibold">{workout.name}</h2>
      <Markdown>{workout.content}</Markdown>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="destructive" onClick={onDelete}>
          Delete
        </Button>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </dialog>
  );
}
