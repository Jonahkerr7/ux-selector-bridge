import * as vscode from 'vscode';
import * as path from 'path';

export interface MappingCandidate {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  confidence: number;
  reason: string;
  matchType: string;
}

const SEARCH_EXTENSIONS = ['tsx', 'jsx', 'ts', 'js', 'vue', 'svelte', 'html'];

export async function mapElementToSource(payload: any, workspaceRoot: string): Promise<MappingCandidate[]> {
  const element = payload.element;
  const candidates: MappingCandidate[] = [];

  const searchPromises: Promise<void>[] = [];

  // Search by text content
  if (element.text && element.text.length > 2 && element.text.length < 100) {
    searchPromises.push(searchByPattern(element.text, workspaceRoot, 'text', candidates));
  }

  // Search by ID
  if (element.id) {
    searchPromises.push(searchByPattern(element.id, workspaceRoot, 'id', candidates));
  }

  // Search by aria-label
  if (element.attributes?.['aria-label']) {
    searchPromises.push(searchByPattern(element.attributes['aria-label'], workspaceRoot, 'ariaLabel', candidates));
  }

  // Search by class names (skip generic ones)
  const meaningfulClasses = (element.classList || []).filter((c: string) =>
    c.length > 2 && !c.match(/^(p|m|w|h|d|flex|grid|block|inline|hidden|relative|absolute|text|bg|border|rounded|shadow|overflow|cursor|transition|transform|opacity|z)-/i)
  );
  for (const cls of meaningfulClasses.slice(0, 3)) {
    searchPromises.push(searchByPattern(cls, workspaceRoot, 'className', candidates));
  }

  await Promise.all(searchPromises);

  // Deduplicate and sort by confidence
  const seen = new Set<string>();
  const deduplicated = candidates.filter(c => {
    const key = `${c.filePath}:${c.lineStart}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Boost confidence for files that match multiple criteria
  const fileMatchCounts = new Map<string, number>();
  for (const c of deduplicated) {
    fileMatchCounts.set(c.filePath, (fileMatchCounts.get(c.filePath) || 0) + 1);
  }
  for (const c of deduplicated) {
    const count = fileMatchCounts.get(c.filePath) || 1;
    if (count > 1) {
      c.confidence = Math.min(1, c.confidence + 0.1 * (count - 1));
      c.reason += ` (+${count} matches in file)`;
    }
  }

  return deduplicated.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
}

async function searchByPattern(
  pattern: string,
  workspaceRoot: string,
  matchType: string,
  candidates: MappingCandidate[]
): Promise<void> {
  // Escape special regex characters
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const includePattern = `**/*.{${SEARCH_EXTENSIONS.join(',')}}`;
  const excludePattern = '**/node_modules/**,**/dist/**,**/build/**,**/.next/**,**/.git/**';

  try {
    const results = await vscode.workspace.findFiles(includePattern, excludePattern, 500);

    for (const fileUri of results) {
      try {
        const doc = await vscode.workspace.openTextDocument(fileUri);
        const text = doc.getText();

        // Check if pattern appears in file
        let searchIndex = 0;
        while (searchIndex < text.length) {
          const idx = text.indexOf(pattern, searchIndex);
          if (idx === -1) break;

          const pos = doc.positionAt(idx);
          const line = pos.line + 1;

          // Determine context range (surrounding lines)
          const lineStart = Math.max(1, line - 2);
          const lineEnd = Math.min(doc.lineCount, line + 2);

          let confidence = 0.3;
          let reason = '';

          switch (matchType) {
            case 'text':
              // Higher confidence if it's in JSX/HTML context
              const lineText = doc.lineAt(pos.line).text;
              if (lineText.includes('>') || lineText.includes('<')) {
                confidence = 0.7;
                reason = `Text "${pattern.slice(0, 30)}" found in markup`;
              } else {
                confidence = 0.4;
                reason = `Text "${pattern.slice(0, 30)}" found in source`;
              }
              break;
            case 'id':
              confidence = 0.85;
              reason = `ID "${pattern}" matched`;
              break;
            case 'ariaLabel':
              confidence = 0.8;
              reason = `aria-label "${pattern}" matched`;
              break;
            case 'className':
              confidence = 0.5;
              reason = `Class "${pattern}" found`;
              break;
            default:
              confidence = 0.3;
              reason = `Pattern "${pattern.slice(0, 20)}" matched`;
          }

          // Boost for component files (PascalCase)
          const fileName = path.basename(fileUri.fsPath, path.extname(fileUri.fsPath));
          if (fileName[0] === fileName[0].toUpperCase() && fileName[0] !== fileName[0].toLowerCase()) {
            confidence += 0.05;
          }

          // Boost for JSX/TSX files
          if (fileUri.fsPath.endsWith('.tsx') || fileUri.fsPath.endsWith('.jsx')) {
            confidence += 0.05;
          }

          candidates.push({
            filePath: fileUri.fsPath,
            lineStart: lineStart,
            lineEnd: lineEnd,
            confidence: Math.min(1, confidence),
            reason,
            matchType,
          });

          searchIndex = idx + pattern.length;

          // Only take first match per file per pattern
          break;
        }
      } catch {
        // Skip files that can't be read
      }
    }
  } catch (err) {
    console.error(`[UX Bridge] Search error for "${pattern}":`, err);
  }
}
