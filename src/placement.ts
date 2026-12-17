import {
  type AnyNode,
  type AnyNodeId,
  emitter,
  runSceneHistoryDraftWrite,
  useScene,
} from "@pascal-app/core";
import { getMovingNode, triggerSFX, useEditor } from "@pascal-app/editor";
import { useViewer } from "@pascal-app/viewer";
import { MirisStreamNode } from "./schema";

type NewStream = { assetId: string; assetName: string; viewerKey: string };

/**
 * Starts placing a new stream the way Pascal's Duplicate does: the node is created as a fresh
 * placement in the active level and handed to Pascal's move tool, which carries it under the
 * cursor onto the floor or the top of a table or shelf, commits it on click and deletes it on
 * Esc. Returns false when there is no level to place into.
 */
export function pickUpNewStream({
  assetId,
  assetName,
  viewerKey,
}: NewStream): boolean {
  const levelId = useViewer.getState().selection.levelId;
  if (!levelId || !assetId) return false;
  // As Pascal's paste does: an unplaced draft is deleted, not left behind.
  if (getMovingNode()) emitter.emit("tool:cancel");

  const stream = MirisStreamNode.parse({
    assetId,
    viewerKey,
    name: assetName || undefined,
    metadata: { isNew: true },
  });
  runSceneHistoryDraftWrite(() =>
    useScene
      .getState()
      .createNode(stream as unknown as AnyNode, levelId as AnyNodeId),
  );
  const draft = useScene.getState().nodes[stream.id as AnyNodeId];
  if (!draft) return false;

  triggerSFX("sfx:item-pick");
  useEditor.getState().setMovingNode(draft);
  useViewer.getState().setSelection({ selectedIds: [] });
  return true;
}
