import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SelectionStore } from "../selection-store.js";
import { mapElementToSource } from "../mapper.js";
import { generateClaudePrompt } from "@ux-bridge/shared";

export function registerGetElementContext(
  server: McpServer,
  store: SelectionStore,
  workspaceRoot: string
): void {
  server.tool(
    "get_element_context",
    "Returns a comprehensive summary of the most recently selected UI element, including its DOM context, computed styles, and ranked source code candidates. This is the primary tool to use when the user wants to modify a UI element they clicked in Chrome.",
    {
      correlationId: z
        .string()
        .optional()
        .describe(
          "The correlationId of a specific selection. If omitted, uses the latest selection."
        ),
      includePrompt: z
        .boolean()
        .default(true)
        .describe(
          "Whether to include a pre-built edit prompt with constraints (default: true)."
        ),
    },
    async ({ correlationId, includePrompt }) => {
      let payload;

      if (correlationId) {
        payload = store.getByCorrelationId(correlationId);
        if (!payload) {
          return {
            content: [
              {
                type: "text" as const,
                text: `No selection found with correlationId "${correlationId}".`,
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
                text: "No element has been selected yet. Use the Chrome extension to click an element on a localhost page.",
              },
            ],
          };
        }
      }

      const candidates = await mapElementToSource(payload, workspaceRoot);

      const sections: string[] = [];

      // Element summary
      const el = payload.element;
      sections.push("## Selected Element\n");
      sections.push(`- **Tag**: \`<${el.tag.toLowerCase()}>\``);
      sections.push(
        `- **Text**: "${el.text?.slice(0, 100) || "(empty)"}"`
      );
      sections.push(`- **Selector**: \`${el.selector}\``);
      if (el.id) sections.push(`- **ID**: \`${el.id}\``);
      if (el.classList.length > 0)
        sections.push(
          `- **Classes**: ${el.classList.map((c) => `\`${c}\``).join(", ")}`
        );

      const attrEntries = Object.entries(el.attributes || {});
      if (attrEntries.length > 0) {
        sections.push(
          `- **Attributes**: ${attrEntries.map(([k, v]) => `\`${k}="${v}"\``).join(", ")}`
        );
      }

      // Page context
      sections.push("\n## Page Context\n");
      sections.push(`- **URL**: ${payload.page.url}`);
      sections.push(`- **Title**: ${payload.page.title}`);
      sections.push(
        `- **Viewport**: ${payload.page.viewport.w}x${payload.page.viewport.h}`
      );
      sections.push(
        `- **Framework**: ${payload.hints.frameworkGuess} (dev server: ${payload.hints.devServer})`
      );

      // Key computed styles
      const styleEntries = Object.entries(payload.styles.computed).filter(
        ([, v]) =>
          v && v !== "none" && v !== "normal" && v !== "0px" && v !== "auto"
      );
      if (styleEntries.length > 0) {
        sections.push("\n## Computed Styles\n");
        for (const [k, v] of styleEntries.slice(0, 12)) {
          sections.push(`- \`${k}\`: \`${v}\``);
        }
      }

      // Source candidates
      sections.push(`\n## Source Candidates (${candidates.length} found)\n`);
      if (candidates.length > 0) {
        for (const [i, c] of candidates.slice(0, 5).entries()) {
          const relPath = c.filePath.startsWith(workspaceRoot)
            ? c.filePath.slice(workspaceRoot.length).replace(/^\//, "")
            : c.filePath;
          sections.push(
            `${i + 1}. **${relPath}** (lines ${c.lineStart}-${c.lineEnd}) -- ` +
              `${(c.confidence * 100).toFixed(0)}% confidence -- ${c.reason}`
          );
        }
      } else {
        sections.push(
          "No source candidates found. Search the workspace manually."
        );
      }

      // Optionally include the full prompt template
      if (includePrompt) {
        sections.push("\n## Edit Prompt\n");
        const prompt = generateClaudePrompt({
          elementPayload: payload,
          candidates,
          workspaceRoot,
        });
        sections.push(prompt);
      }

      return {
        content: [
          {
            type: "text" as const,
            text: sections.join("\n"),
          },
        ],
      };
    }
  );
}
