import { ClaudePromptContext } from './types.js';

export function generateClaudePrompt(ctx: ClaudePromptContext): string {
  const { elementPayload, candidates, workspaceRoot } = ctx;
  const { element, page, styles } = elementPayload;

  const candidateList = candidates
    .slice(0, 5)
    .map((c, i) => {
      const relPath = c.filePath.replace(workspaceRoot, '').replace(/^\//, '');
      return `${i + 1}) ${relPath} (lines ${c.lineStart}-${c.lineEnd}) confidence=${(c.confidence * 100).toFixed(0)}% reason="${c.reason}"`;
    })
    .join('\n');

  const attrStr = Object.entries(element.attributes)
    .map(([k, v]) => `${k}="${v}"`)
    .join(', ');

  const styleStr = Object.entries(styles.computed)
    .filter(([, v]) => v && v !== 'none' && v !== 'normal' && v !== '0px')
    .slice(0, 10)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');

  return `You are an expert front-end prototyping assistant.

Task:
Make a targeted change to the UI element described below. Do NOT refactor unrelated code. Prefer smallest diff.

Selected element context:
- URL: ${page.url}
- Selector: ${element.selector}
- Tag: <${element.tag.toLowerCase()}>
- Text: "${element.text}"
- ID: ${element.id || '(none)'}
- Classes: ${element.classList.join(', ') || '(none)'}
- Attributes: ${attrStr || '(none)'}
- Computed styles (key): ${styleStr}

Workspace candidates (ranked):
${candidateList || '(no candidates found — search workspace manually)'}

Constraints:
- Keep existing patterns and style conventions.
- If multiple candidates exist, propose edits for the top candidate only, and explain why.
- Output must be a unified diff patch.
- After diff, give a 3-bullet rationale.

Now produce the patch.`;
}
