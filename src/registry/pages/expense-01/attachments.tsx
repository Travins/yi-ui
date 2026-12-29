import { FileText, X } from "lucide-react"

import { Button } from "@/components/ui/button"

import { formatSize, type ExpenseLabels } from "./config"
import type { ExpenseAttachment } from "./types"

/** 已经上传的票据。传入 `onRemove` 后可以移除。 */
function ExpenseAttachments({
  attachments,
  labels,
  disabled,
  onRemove,
}: {
  attachments: ExpenseAttachment[]
  labels: ExpenseLabels
  disabled?: boolean
  onRemove?: (id: string) => void
}) {
  if (!attachments.length) return null
  return (
    <ul
      data-slot="expense-01-attachments"
      className="grid gap-2 @2xl/expense:grid-cols-2"
    >
      {attachments.map((file) => (
        <li
          key={file.id}
          className="flex min-h-10 min-w-0 items-center gap-2.5 rounded-md border border-edge px-3 py-1.5 text-sm"
        >
          <FileText
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          {file.url ? (
            <a
              href={file.url}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {file.name}
            </a>
          ) : (
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
          )}
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {formatSize(file.size)}
          </span>
          {onRemove && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="-mr-2 text-muted-foreground"
              disabled={disabled}
              aria-label={labels.removeAttachment(file.name)}
              onClick={() => onRemove(file.id)}
            >
              <X />
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

export { ExpenseAttachments }
