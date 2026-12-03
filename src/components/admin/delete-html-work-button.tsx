"use client";

import { deleteHtmlWork } from "@/app/(admin)/admin/karya/actions";

export function DeleteHtmlWorkButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteHtmlWork}
      onSubmit={(e) => {
        if (!window.confirm(`Hapus karya "${name}"? File HTML-nya ikut terhapus dan tidak bisa dibatalkan.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-sm font-medium text-red-600 hover:underline">
        Hapus
      </button>
    </form>
  );
}
