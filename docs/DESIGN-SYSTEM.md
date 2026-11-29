# Design System: Blue

The styling is Tailwind CSS v4 with tokens defined in `client/src/index.css` via `@theme`, and no component library.
**Rule:** components use the token utilities (`bg-primary-600`, `text-muted`, `rounded-card`), never raw palette classes like `bg-blue-600`.

## Tokens
```css
@import "tailwindcss";

@theme {
  /* Brand: blue */
  --color-primary-50:  #eff6ff;
  --color-primary-100: #dbeafe;
  --color-primary-200: #bfdbfe;
  --color-primary-300: #93c5fd;
  --color-primary-400: #60a5fa;
  --color-primary-500: #3b82f6;
  --color-primary-600: #2563eb;  /* main brand / primary buttons */
  --color-primary-700: #1d4ed8;  /* hover */
  --color-primary-800: #1e40af;
  --color-primary-900: #1e3a8a;  /* sidebar background */

  /* Surfaces & text */
  --color-surface:   #ffffff;    /* cards, panels */
  --color-canvas:    #f1f5f9;    /* app background (slate-100) */
  --color-border:    #e2e8f0;    /* slate-200 */
  --color-ink:       #0f172a;    /* primary text (slate-900) */
  --color-muted:     #64748b;    /* secondary text (slate-500) */

  /* Status */
  --color-success-50: #ecfdf5;  --color-success-600: #059669;
  --color-warning-50: #fffbeb;  --color-warning-600: #d97706;
  --color-danger-50:  #fef2f2;  --color-danger-600:  #dc2626;  --color-danger-700: #b91c1c;

  /* Shape & depth */
  --radius-card: 0.75rem;
  --radius-control: 0.5rem;
  --shadow-card: 0 1px 2px rgb(15 23 42 / 0.06), 0 1px 3px rgb(15 23 42 / 0.10);
  --shadow-pop:  0 10px 25px -5px rgb(15 23 42 / 0.15);

  /* Type */
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
}
```

## Layout
- **App shell:**
  - Sidebar `w-60 bg-primary-900 text-white`. The active link is `bg-primary-700`.
  - Header `h-14 bg-surface border-b border-border`.
  - Content area `bg-canvas p-6`.
- **Cards:** `bg-surface rounded-card shadow-card border border-border p-4`.
- **POS:** a two-column layout, the product grid (`flex-1`) and the cart panel (`w-96`, sticky, full height). On narrow screens they stack.

## Primitives (`client/src/components/ui/`)
| Component | Variants / props | Base style |
|---|---|---|
| `Button` | `variant: primary \| secondary \| danger \| ghost`, `size: sm \| md`, `loading`, `fullWidth` | `rounded-control font-medium focus-visible:ring-2 ring-primary-500/50 disabled:opacity-50`<br>primary: `bg-primary-600 hover:bg-primary-700 text-white`<br>secondary: `bg-surface border border-border text-ink hover:bg-canvas` |
| `Input` | `label`, `error`, plus native props | `rounded-control border-border focus:border-primary-500 focus:ring-2 ring-primary-500/20`. On error the border is `border-danger-600` with an error message below. |
| `Select` | `label`, `error`, `options` | same as Input |
| `Modal` | `open`, `onClose`, `title`, `footer` | backdrop `bg-ink/40`, panel `bg-surface rounded-card shadow-pop`, closes on Esc |
| `Table` | `Table`, `Th`, `Td` helpers | header `bg-canvas text-muted text-xs uppercase`, rows `border-b border-border hover:bg-primary-50/40` |
| `Badge` | `tone: primary \| success \| warning \| danger \| neutral` | `rounded-full px-2 py-0.5 text-xs font-medium` using the tone's `-50` background and `-600` text |
| `Spinner` | `size` | `animate-spin border-primary-600 border-t-transparent` |
| `Toast` | via `toast.success/error(msg)` | bottom-right stack, auto-dismiss after 3 s |
| `ImagePicker` | `value?: url`, `onChange(file)`, `maxBytes` | dashed `border-primary-300` drop zone with preview |

## Formatting
- Money: `formatLKR(cents)` gives `Rs 1,250.00`, using `Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' })`.
- Dates: `toLocaleString('en-LK')`.

## Print (receipt)
- `@media print`: hide `[data-print-hide]`, set the page to `@page { size: 80mm auto; margin: 4mm }`, and use a monospaced body for the receipt.
