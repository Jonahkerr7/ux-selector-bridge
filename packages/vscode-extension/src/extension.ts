import * as vscode from 'vscode';
import WebSocket from 'ws';
import { SelectionPanelProvider } from './panel';
import { mapElementToSource, MappingCandidate } from './mapper';
import { generateClaudePrompt } from './prompt';

const DEFAULT_PORT = 9800;
const DEFAULT_HOST = '127.0.0.1';

let ws: WebSocket | null = null;
let statusBarItem: vscode.StatusBarItem;
let panelProvider: SelectionPanelProvider;
let lastPayload: any = null;
let lastCandidates: MappingCandidate[] = [];
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export function activate(context: vscode.ExtensionContext) {
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = 'uxBridge.connect';
  statusBarItem.text = '$(plug) UX Bridge';
  statusBarItem.tooltip = 'Click to connect to UX Bridge';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  panelProvider = new SelectionPanelProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.commands.registerCommand('uxBridge.connect', () => connectToBridge()),
    vscode.commands.registerCommand('uxBridge.disconnect', () => disconnectFromBridge()),
    vscode.commands.registerCommand('uxBridge.showPanel', () => panelProvider.show()),
    vscode.commands.registerCommand('uxBridge.copyClaudePrompt', () => copyClaudePrompt()),
    vscode.commands.registerCommand('uxBridge.focusSelection', () => focusSelection()),
  );

  // Auto-connect on activation
  connectToBridge();
}

function connectToBridge() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    vscode.window.showInformationMessage('Already connected to UX Bridge');
    return;
  }

  const url = `ws://${DEFAULT_HOST}:${DEFAULT_PORT}/ws`;

  try {
    ws = new WebSocket(url);

    ws.on('open', () => {
      statusBarItem.text = '$(check) UX Bridge';
      statusBarItem.tooltip = 'Connected to UX Bridge';
      statusBarItem.backgroundColor = undefined;
      vscode.window.showInformationMessage('Connected to UX Bridge server');
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    });

    ws.on('message', async (data) => {
      try {
        const payload = JSON.parse(data.toString());
        if (payload.type === 'ELEMENT_SELECTED') {
          lastPayload = payload;
          await handleElementSelected(payload);
        }
      } catch (e) {
        console.error('[UX Bridge] Failed to parse message:', e);
      }
    });

    ws.on('close', () => {
      statusBarItem.text = '$(plug) UX Bridge';
      statusBarItem.tooltip = 'Disconnected — click to reconnect';
      statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
      scheduleReconnect();
    });

    ws.on('error', (err) => {
      console.error('[UX Bridge] WebSocket error:', err.message);
      statusBarItem.text = '$(error) UX Bridge';
      statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    });
  } catch (err: any) {
    vscode.window.showErrorMessage(`Failed to connect to UX Bridge: ${err.message}`);
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectToBridge();
  }, 5000);
}

function disconnectFromBridge() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (ws) {
    ws.close();
    ws = null;
  }
  statusBarItem.text = '$(plug) UX Bridge';
  statusBarItem.tooltip = 'Disconnected';
  statusBarItem.backgroundColor = undefined;
}

async function handleElementSelected(payload: any) {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders?.length) {
    panelProvider.updatePayload(payload, []);
    panelProvider.show();
    return;
  }

  const workspaceRoot = workspaceFolders[0].uri.fsPath;

  // Run mapper
  const candidates = await mapElementToSource(payload, workspaceRoot);
  lastCandidates = candidates;

  // Show panel
  panelProvider.updatePayload(payload, candidates);
  panelProvider.show();

  // Show notification
  const tag = payload.element.tag.toLowerCase();
  const text = payload.element.text?.slice(0, 30) || '';
  const msg = `UX Bridge: <${tag}> "${text}" — ${candidates.length} candidate(s) found`;

  if (candidates.length > 0) {
    const action = await vscode.window.showInformationMessage(msg, 'Open Top Match', 'Copy Prompt');
    if (action === 'Open Top Match') {
      openCandidate(candidates[0], workspaceRoot);
    } else if (action === 'Copy Prompt') {
      copyClaudePrompt();
    }
  } else {
    vscode.window.showInformationMessage(msg);
  }
}

async function openCandidate(candidate: MappingCandidate, workspaceRoot: string) {
  const uri = vscode.Uri.file(candidate.filePath);
  const doc = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(doc);

  const startLine = Math.max(0, candidate.lineStart - 1);
  const endLine = Math.max(startLine, candidate.lineEnd - 1);

  const range = new vscode.Range(startLine, 0, endLine, 0);
  editor.selection = new vscode.Selection(range.start, range.end);
  editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
}

async function focusSelection() {
  if (!lastPayload) {
    vscode.window.showWarningMessage('No element selected yet');
    return;
  }

  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders?.length) return;
  const workspaceRoot = workspaceFolders[0].uri.fsPath;

  if (lastCandidates.length === 0) {
    vscode.window.showWarningMessage('No source candidates found for last selection');
    return;
  }

  if (lastCandidates.length === 1) {
    openCandidate(lastCandidates[0], workspaceRoot);
    return;
  }

  // Show quick pick for multiple candidates
  const items = lastCandidates.map((c, i) => ({
    label: `${i + 1}. ${c.filePath.replace(workspaceRoot, '').replace(/^\//, '')}`,
    description: `Lines ${c.lineStart}-${c.lineEnd} (${(c.confidence * 100).toFixed(0)}%)`,
    detail: c.reason,
    candidate: c,
  }));

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a source candidate to open',
  });

  if (picked) {
    openCandidate((picked as any).candidate, workspaceRoot);
  }
}

async function copyClaudePrompt() {
  if (!lastPayload) {
    vscode.window.showWarningMessage('No element selected yet');
    return;
  }

  const workspaceFolders = vscode.workspace.workspaceFolders;
  const workspaceRoot = workspaceFolders?.[0]?.uri.fsPath || '';

  const prompt = generateClaudePrompt(lastPayload, lastCandidates, workspaceRoot);
  await vscode.env.clipboard.writeText(prompt);
  vscode.window.showInformationMessage('Claude prompt copied to clipboard');
}

export function deactivate() {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (ws) ws.close();
}
