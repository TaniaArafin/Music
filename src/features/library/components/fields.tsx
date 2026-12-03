// Small form pieces shared by the playlist and upload forms.

export const inputClass =
  "w-full rounded-xl border border-eggplant-200 bg-white px-4 py-2.5 text-eggplant-900 placeholder-eggplant-400 outline-none focus:border-blossom-400 focus:ring-2 focus:ring-blossom-200 aria-[invalid=true]:border-red-400";

export const labelClass = "mb-1 block text-sm font-semibold text-eggplant-800";

export function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-600">
      {messages[0]}
    </p>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}
