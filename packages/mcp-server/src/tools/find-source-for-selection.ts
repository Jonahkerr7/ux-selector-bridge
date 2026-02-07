import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SelectionStore } from "../selection-store.js";
import { mapElementToSource } from "../mapper.js";

export function registerFindSourceForSelection(
  server: McpServer,
  store: SelectionStore,
  workspaceRoot: string
): void {
  server.tool(
    "find_source_for_selection",
    "Searches the workspace for source files that likely define or render the selected UI element. Returns ranked candidates with file paths, line ranges, confidence scores, and match reasons. If no correlationId is provided, uses the most recent selection.",
    {
      correlationId: z
        .string()
        .optional()
        .describe(
          "The correlationId of a specific selection. If omitted, uses the latest selection."
        ),
    },
    async ({ correlationId }) => {
      let payload;

      if (correlationId) {
        payload = store.getByCorrelationId(correlationId);
        if (!payload) {
          return {
            content: [
              {
                type: "text" as const,
                text: `No selection found with correlationId "${correlationId}". Use get_selection_history to see available selections.`,
              },
            ],
          };
        }
      } else {
        payload = store.latest();
        if (!payload) {
          return {
            content: [
              {
                type: "text" as const,
                text: "No element has been selected yet. Use the Chrome extension to click an element.",
              },
            ],
          };
        }
      }

      const candidates = await mapElementToSource(payload, workspaceRoot);

      if (candidates.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text:
                "No source candidates found for this element. The element may be generated dynamically, " +
                "from a third-party library, or the workspace root may not contain the relevant source files.\n\n" +
                `Workspace root: ${workspaceRoot}\n` +
                `Element: <${payload.element.tag.toLowerCase()}> "${payload.element.text?.slice(0, 50)}"`,
            },
          ],
        };
      }

      const result = candidates.map((c) => ({
        filePath: c.filePath,
        relativePath: c.filePath.startsWith(workspaceRoot)
          ? c.filePath.slice(workspaceRoot.length).replace(/^\//, "")
          : c.filePath,
        lineStart: c.lineStart,
        lineEnd: c.lineEnd,
        confidence: `${(c.confidence * 100).toFixed(0)}%`,
        reason: c.reason,
        matchType: c.matchType,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );
}
