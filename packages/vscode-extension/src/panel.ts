import * as vscode from 'vscode';
import { MappingCandidate } from './mapper';

export class SelectionPanelProvider {
  private panel: vscode.WebviewPanel | undefined;
  private lastPayload: any = null;
  private lastCandidates: MappingCandidate[] = [];

  constructor(private readonly extensionUri: vscode.Uri) {}

  public updatePayload(payload: any, candidates: MappingCandidate[]) {
    this.lastPayload = payload;
    this.lastCandidates = candidates;
    if (this.panel) {
      this.panel.webview.html = this.getHtml();
    }
  }

  public show() {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Beside);
      this.panel.webview.html = this.getHtml();
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'uxBridgeSelection',
      'UX Bridge Selection',
      vscode.ViewColumn.Beside,
      { enableScripts: true }
    );

    this.panel.webview.html = this.getHtml();

    this.panel.webview.onDidReceiveMessage((msg) => {
      if (msg.command === 'openFile') {
        const candidate = this.lastCandidates[msg.index];
        if (candidate) {
          vscode.commands.executeCommand('uxBridge.focusSelection');
        }
      } else if (msg.command === 'copyPrompt') {
        vscode.commands.executeCommand('uxBridge.copyClaudePrompt');
      }
    });

    this.panel.onDidDispose(() => {
      this.panel = undefined;
    });
  }

  private getHtml(): string {
    if (!this.lastPayload) {
      return `<!DOCTYPE html>
<html><body style="font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 16px;">
<h2>UX Selector Bridge</h2>
<p>No element selected yet. Use the Chrome extension to select an element.</p>
</body></html>`;
    }

    const el = this.lastPayload.element;
    const page = this.lastPayload.page;
    const styles = this.lastPayload.styles;

    const candidatesHtml = this.lastCandidates.length > 0
      ? this.lastCandidates.map((c, i) => {
          const relPath = c.filePath.replace(/^.*\//, '');
          return `<div style="padding:6px 8px;margin:4px 0;background:var(--vscode-editor-background);border-radius:4px;cursor:pointer;border:1px solid var(--vscode-widget-border)" onclick="openFile(${i})">
            <strong>${i + 1}. ${relPath}</strong> <span style="opacity:0.7">Lines ${c.lineStart}-${c.lineEnd}</span><br>
            <span style="font-size:11px;opacity:0.8">${(c.confidence * 100).toFixed(0)}% — ${c.reason}</span>
          </div>`;
        }).join('')
      : '<p style="opacity:0.6">No candidates found</p>';

    const attrsHtml = Object.entries(el.attributes || {})
      .map(([k, v]: [string, any]) => `<code>${k}="${v}"</code>`)
      .join(', ');

    const stylesHtml = Object.entries(styles?.computed || {})
      .filter(([, v]: [string, any]) => v && v !== 'none' && v !== 'normal' && v !== '0px' && v !== 'auto')
      .slice(0, 12)
      .map(([k, v]: [string, any]) => `<div><code style="opacity:0.7">${k}:</code> <code>${v}</code></div>`)
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 16px; font-size: 13px; }
  h2 { margin: 0 0 4px; font-size: 16px; }
  h3 { margin: 16px 0 6px; font-size: 13px; text-transform: uppercase; opacity: 0.7; letter-spacing: 0.5px; }
  .tag { display: inline-block; padding: 2px 8px; background: var(--vscode-badge-background); color: var(--vscode-badge-foreground); border-radius: 3px; font-family: monospace; font-size: 12px; }
  .section { margin: 8px 0; }
  code { font-family: var(--vscode-editor-font-family); font-size: 12px; }
  .btn { display: inline-block; padding: 6px 14px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; cursor: pointer; font-size: 12px; margin: 4px 4px 4px 0; }
  .btn:hover { background: var(--vscode-button-hoverBackground); }
  .meta { font-size: 11px; opacity: 0.6; }
</style>
</head>
<body>
  <h2>Element Selected</h2>
  <p class="meta">${page.url} — ${new Date(this.lastPayload.timestamp).toLocaleTimeString()}</p>

  <div class="section">
    <span class="tag">&lt;${el.tag.toLowerCase()}&gt;</span>
    ${el.id ? `<span class="tag">#${el.id}</span>` : ''}
    ${(el.classList || []).map((c: string) => `<span class="tag">.${c}</span>`).join(' ')}
  </div>

  ${el.text ? `<div class="section"><strong>Text:</strong> "${el.text.slice(0, 100)}"</div>` : ''}

  <div class="section"><strong>Selector:</strong><br><code>${el.selector}</code></div>

  ${attrsHtml ? `<div class="section"><strong>Attributes:</strong> ${attrsHtml}</div>` : ''}

  <h3>Source Candidates</h3>
  ${candidatesHtml}

  <h3>Computed Styles</h3>
  <div class="section" style="font-size:12px">${stylesHtml || '<p style="opacity:0.6">None captured</p>'}</div>

  <div style="margin-top:16px">
    <button class="btn" onclick="copyPrompt()">Copy Claude Prompt</button>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    function openFile(index) { vscode.postMessage({ command: 'openFile', index }); }
    function copyPrompt() { vscode.postMessage({ command: 'copyPrompt' }); }
  </script>
</body>
</html>`;
  }
}
