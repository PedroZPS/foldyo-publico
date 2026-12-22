import type { ToolDefinition, ToolId } from '../core/types';

export const TOOLS: ToolDefinition[] = [
    {
        id: 'merge',
        category: 'organize',
        accept: 'application/pdf,.pdf',
        multiple: true,
        limits: { maxFileMB: 200, maxTotalMB: 400 },
    },
    {
        id: 'compress',
        category: 'optimize',
        accept: 'application/pdf,.pdf',
        multiple: false,
        limits: { maxFileMB: 100, maxTotalMB: 100 },
        showSizeComparison: true,
        options: [
            { key: 'level', type: 'select', default: 'balanced', choices: ['light', 'balanced', 'strong'] },
            { key: 'target', type: 'select', default: '0', choices: ['0', '100', '200', '500', '1000', '2000'] },
        ],
    },
    {
        id: 'pdf-to-word',
        category: 'convert',
        accept: 'application/pdf,.pdf',
        multiple: false,
        limits: { maxFileMB: 50, maxTotalMB: 50 },
        options: [
            { key: 'ocrLang', type: 'select', default: 'eng', choices: ['spa', 'eng', 'por', 'ind'] },
            { key: 'layout', type: 'select', default: 'flow', choices: ['flow', 'exact'] },
        ],
    },
    {
        id: 'split',
        inMoreMenu: true,
        category: 'organize',
        accept: 'application/pdf,.pdf',
        multiple: false,
        limits: { maxFileMB: 200, maxTotalMB: 200 },
        options: [
            { key: 'mode', type: 'select', default: 'all', choices: ['all', 'ranges'] },
            { key: 'ranges', type: 'text', default: '', showWhen: { key: 'mode', equals: 'ranges' } },
        ],
    },
    {
        id: 'rotate',
        inMoreMenu: true,
        category: 'organize',
        accept: 'application/pdf,.pdf',
        multiple: false,
        limits: { maxFileMB: 200, maxTotalMB: 200 },
    },
    {
        id: 'delete-pages',
        inMoreMenu: true,
        category: 'organize',
        accept: 'application/pdf,.pdf',
        multiple: false,
        limits: { maxFileMB: 200, maxTotalMB: 200 },
    },
    {
        id: 'images-to-pdf',
        category: 'convert',
        accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
        multiple: true,
        limits: { maxFileMB: 50, maxTotalMB: 300 },
    },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<ToolId, ToolDefinition>;
