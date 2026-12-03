"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { isRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "../code";

export function JoinRoomForm() {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = normalizeRoomCode(value);
    if (!isRoomCode(code)) {
      setError(`Room codes are ${ROOM_CODE_LENGTH} letters and numbers, like K7QP2M.`);
      return;
    }
    setError(null);
    router.push(`/room/${code}`);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex-1">
        <label htmlFor={inputId} className="sr-only">
          Room code
        </label>
        <input
          id={inputId}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter a code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="w-full rounded-full border border-eggplant-200 px-5 py-3 font-mono uppercase tracking-[0.3em] text-eggplant-950 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-eggplant-700 focus:border-blossom-400 focus:outline-none focus:ring-4 focus:ring-blossom-100"
        />
        {error && (
          <p id={errorId} role="alert" className="mt-2 px-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
      <Button type="submit">Join</Button>
    </form>
  );
}
