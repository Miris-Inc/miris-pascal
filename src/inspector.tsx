"use client";

import {
  HaveData,
  HaveMetadata,
  HaveNothing,
  type ReadyState,
} from "@miris-inc/three";
import { type AnyNodeId, useScene } from "@pascal-app/core";
import { PanelSection } from "@pascal-app/editor";
import { useState } from "react";
import type { MirisStreamNode } from "./schema";
import { useMirisStore } from "./store";

const READY_STATE_LABELS: Record<ReadyState, string> = {
  [HaveNothing]: "Waiting",
  [HaveMetadata]: "Streaming",
  [HaveData]: "Ready",
};

const inputClass =
  "min-w-0 rounded-lg border border-border/50 bg-transparent px-2.5 py-1.5 text-xs outline-none placeholder:text-muted-foreground/60 focus:ring-1";

/**
 * The stream's inspector section: asset ID, viewer key and status. Pascal's fields have no text
 * kind, so the two strings are inputs here.
 */
export default function MirisStreamInspector({
  node,
}: {
  node: MirisStreamNode;
}) {
  const readyState = useMirisStore(
    (state) => state.readyStates[node.id] ?? HaveNothing,
  );
  return (
    <PanelSection title="Miris stream">
      <div className="flex flex-col gap-2 px-3 py-2 text-xs">
        <NodeTextField label="Asset ID" node={node} field="assetId" />
        <NodeTextField
          label="Viewer key"
          node={node}
          field="viewerKey"
          secret
        />
        <div className="text-muted-foreground flex items-center justify-between">
          <span>Status</span>
          <span className="text-foreground">
            {READY_STATE_LABELS[readyState]}
          </span>
        </div>
        {readyState === HaveNothing && (
          <p className="text-muted-foreground">
            If this stays at Waiting, check the asset ID, and that the viewer
            key opens it and has not expired.
          </p>
        )}
      </div>
    </PanelSection>
  );
}

function NodeTextField({
  label,
  node,
  field,
  secret = false,
}: {
  label: string;
  node: MirisStreamNode;
  field: "assetId" | "viewerKey";
  secret?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? node[field];
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next === node[field]) return;
    useScene
      .getState()
      .updateNode(
        node.id as AnyNodeId,
        { [field]: next } as Partial<MirisStreamNode> as never,
      );
  };
  return (
    <label className="flex flex-col gap-1">
      <span className="text-muted-foreground">{label}</span>
      <input
        autoComplete="off"
        className={inputClass}
        onBlur={commit}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        spellCheck={false}
        type={secret ? "password" : "text"}
        value={value}
      />
    </label>
  );
}
