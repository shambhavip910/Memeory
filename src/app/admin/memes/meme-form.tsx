"use client";

// CLIENT COMPONENT: the create / edit form for a meme template.
// It needs the browser because of the LIVE PREVIEW: pick an image or a
// caption layout and you instantly see where the captions will sit.

import Link from "next/link";
import { useActionState, useEffect, useState, startTransition } from "react";
import { Meme } from "@/components/meme";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CaptionSlot, MemeTemplate } from "@/db/schema";
import { CAPTION_PRESETS, type CaptionPresetKey, parseCaptionSlots } from "@/lib/caption-slots";
import { type MemeFormState, saveMemeTemplate } from "./actions";

type PresetChoice = CaptionPresetKey | "custom";

// Which preset matches the template's slots? ("custom" if none does)
function detectPreset(slots: CaptionSlot[]): PresetChoice {
  const json = JSON.stringify(slots);
  const match = Object.entries(CAPTION_PRESETS).find(([, preset]) => JSON.stringify(preset.slots) === json);
  return (match?.[0] as CaptionPresetKey) ?? "custom";
}

export function MemeForm({ template }: { template?: MemeTemplate }) {
  const [state, formAction, pending] = useActionState(saveMemeTemplate, {} as MemeFormState);

  // ---- Image preview ----
  const [image, setImage] = useState(
    template ? { url: template.imageUrl, width: template.width, height: template.height } : null,
  );

  function onPickImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    // A temporary "blob:" URL lets the browser show the file before it's uploaded.
    const url = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.onload = () => setImage({ url, width: probe.naturalWidth, height: probe.naturalHeight });
    probe.src = url;
  }

  // Free the temporary URL when it's replaced or the form closes.
  useEffect(() => {
    const url = image?.url;
    return () => {
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [image?.url]);

  // ---- Caption layout ----
  const initialSlots = template?.captionSlots ?? CAPTION_PRESETS["top-bottom"].slots;
  const [preset, setPreset] = useState<PresetChoice>(detectPreset(initialSlots));
  const [customJson, setCustomJson] = useState(JSON.stringify(initialSlots, null, 2));

  const customResult = parseCaptionSlots(customJson);
  const slots: CaptionSlot[] =
    preset === "custom" ? ("slots" in customResult ? customResult.slots : []) : CAPTION_PRESETS[preset].slots;

  // Preview text: each slot shows its own label ("Top text", ...).
  const sampleCaptions = Object.fromEntries(slots.map((slot) => [slot.id, slot.label]));

  // Why onSubmit instead of <form action={formAction}>? React resets a form
  // after a form action runs, which would wipe this long form (and the
  // chosen image) whenever there's a validation error. Calling the Server
  // Action ourselves keeps everything the admin typed.
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_minmax(0,420px)]">
      {template && <input type="hidden" name="id" value={template.id} />}
      <input type="hidden" name="captionSlots" value={JSON.stringify(slots)} />

      <div className="space-y-6">
        {state.error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {state.error}
          </p>
        )}

        <Field label={template ? "Replace image (optional)" : "Image"} htmlFor="image" hint="PNG, JPG, WebP or GIF, up to 4 MB.">
          <Input
            id="image"
            name="image"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            required={!template}
            onChange={onPickImage}
            className="h-auto rounded-xl py-2"
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-[1fr_180px]">
          <Field label="Name" htmlFor="name">
            <Input id="name" name="name" required maxLength={60} defaultValue={template?.name} className="h-11 rounded-xl" />
          </Field>
          <Field label="Kind" htmlFor="kind">
            <select
              id="kind"
              name="kind"
              defaultValue={template?.kind ?? "meme"}
              className="h-11 w-full rounded-xl border border-input bg-transparent px-3 text-sm dark:bg-input/30"
            >
              <option value="meme">Meme template</option>
              <option value="cartoon">Cartoon</option>
            </select>
          </Field>
        </div>

        <Field label="Alt text" htmlFor="altText" hint="Describe the picture for people using screen readers.">
          <Textarea id="altText" name="altText" required maxLength={250} defaultValue={template?.altText} className="rounded-xl" />
        </Field>

        <Field
          label="Usage hint (for the AI)"
          htmlFor="usageHint"
          hint="When does this meme fit? e.g. “Comparing a bad option with a better one.”"
        >
          <Textarea id="usageHint" name="usageHint" required maxLength={400} defaultValue={template?.usageHint} className="rounded-xl" />
        </Field>

        <Field label="Tags" htmlFor="tags" hint="Comma separated: comparison, reaction, debugging">
          <Input id="tags" name="tags" defaultValue={template?.tags.join(", ")} className="h-11 rounded-xl" />
        </Field>

        <Field label="Source / credit (optional)" htmlFor="sourceCredit">
          <Input
            id="sourceCredit"
            name="sourceCredit"
            maxLength={150}
            defaultValue={template?.sourceCredit ?? ""}
            className="h-11 rounded-xl"
          />
        </Field>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Caption layout</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CAPTION_PRESETS) as CaptionPresetKey[]).map((key) => (
              <PresetButton key={key} active={preset === key} onClick={() => setPreset(key)}>
                {CAPTION_PRESETS[key].label}
              </PresetButton>
            ))}
            <PresetButton active={preset === "custom"} onClick={() => setPreset("custom")}>
              Custom
            </PresetButton>
          </div>
          {preset === "custom" && (
            <div className="space-y-2">
              <Textarea
                aria-label="Custom caption slots (JSON)"
                value={customJson}
                onChange={(event) => setCustomJson(event.target.value)}
                rows={10}
                className="rounded-xl font-mono text-xs"
                spellCheck={false}
              />
              <p className="text-xs text-muted-foreground">
                Each slot: id, label, and x / y / w / h as percentages of the image.
              </p>
              {"error" in customResult && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {customResult.error}
                </p>
              )}
            </div>
          )}
        </fieldset>

        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" name="active" defaultChecked={template?.active ?? true} className="size-4 accent-primary" />
          Active (the AI can use it in new lessons)
        </label>

        <div className="flex gap-3">
          <Button type="submit" size="lg" className="h-11 rounded-xl px-6 text-base" disabled={pending}>
            {pending ? "Saving…" : template ? "Save changes" : "Add to library"}
          </Button>
          <Link href="/admin/memes" className={buttonVariants({ variant: "ghost", size: "lg", className: "h-11 rounded-xl" })}>
            Cancel
          </Link>
        </div>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start" aria-label="Preview">
        <p className="text-sm font-medium">Preview</p>
        {image ? (
          <Meme
            template={{ imageUrl: image.url, width: image.width, height: image.height, altText: "Preview", captionSlots: slots }}
            captions={sampleCaptions}
            showSlots
          />
        ) : (
          <div className="grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed text-sm text-muted-foreground">
            Pick an image to see the preview
          </div>
        )}
        <p className="text-xs text-muted-foreground">Dashed boxes show where the AI&apos;s captions will go.</p>
      </aside>
    </form>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function PresetButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      type="button"
      variant={active ? "default" : "outline"}
      aria-pressed={active}
      onClick={onClick}
      className="h-9 rounded-xl"
    >
      {children}
    </Button>
  );
}
