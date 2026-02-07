export const DEFAULT_BRIDGE_PORT = 9800;
export const DEFAULT_WS_PATH = '/ws';
export const DEFAULT_HTTP_PATH = '/event';
export const BRIDGE_ORIGIN = `http://127.0.0.1:${DEFAULT_BRIDGE_PORT}`;

export const KEY_COMPUTED_STYLES = [
  'color', 'backgroundColor', 'fontSize', 'fontFamily', 'fontWeight',
  'padding', 'margin', 'border', 'borderRadius', 'display', 'position',
  'width', 'height', 'lineHeight', 'textAlign', 'opacity',
] as const;

export const SEARCHABLE_EXTENSIONS = [
  '.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.html', '.css', '.scss',
] as const;
