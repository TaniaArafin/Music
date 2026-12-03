"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { createRoom } from "../actions";

export function CreateRoomButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleClick = () => {
    setError(null);
    startTransition(async () => {
      const result = await createRoom();
      if (result.ok) router.push(`/room/${result.data.code}`);
      else setError(result.error);
    });
  };

  return (
    <div>
      <Button type="button" onClick={handleClick} disabled={pending}>
        {pending ? "Creating…" : "Create a room"}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
