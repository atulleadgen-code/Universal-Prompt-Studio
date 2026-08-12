"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog } from "@/components/ui/dialog";

interface SaveDialogProps {
  open: boolean;
  onClose: () => void;
  defaultTitle: string;
  mode: "quick" | "chat" | "canvas";
  onSave: (title: string, tags: string[]) => void;
}

export function SaveDialog({
  open,
  onClose,
  defaultTitle,
  mode,
  onSave,
}: SaveDialogProps) {
  const [title, setTitle] = React.useState(defaultTitle);
  const [tagsInput, setTagsInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const submit = () => {
    if (!title.trim()) return;
    setSaving(true);
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    onSave(title.trim(), tags);
    setSaving(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Save to Library"
      description={`Saving from the ${mode} mode. Your prompt is stored in this browser's localStorage.`}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="save-title">Title</Label>
          <Input
            id="save-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. TaskFlow AI master prompt"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="save-tags">Tags (comma separated, optional)</Label>
          <Input
            id="save-tags"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="web-app, ai, v1"
          />
          <p className="text-xs text-muted-foreground">
            Tags help you filter your library later.
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Save
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
