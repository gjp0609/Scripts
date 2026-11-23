import MarkdownIt from 'markdown-it';
import taskLists from 'markdown-it-task-lists';
import katexPlugin from '@vscode/markdown-it-katex';
import DOMPurify from 'dompurify';
import { highlightCode } from './highlight.js';

const md = new MarkdownIt({
    html: false,
    linkify: true,
    typographer: true,
    breaks: false,
    highlight(str, lang) {
        return highlightCode(str, lang);
    },
});

md.use(taskLists, { enabled: true, label: true });
md.use(katexPlugin, { throwOnError: false, errorColor: '#f85149', strict: false });

// 给外部链接加 target=_blank / rel
const defaultLinkOpen =
    md.renderer.rules.link_open ||
    function (tokens, idx, options, env, self) {
        return self.renderToken(tokens, idx, options);
    };
md.renderer.rules.link_open = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    const href = token.attrGet('href') || '';
    if (/^https?:\/\//i.test(href)) {
        token.attrSet('target', '_blank');
        token.attrSet('rel', 'noopener noreferrer');
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
};

export function renderMarkdown(src) {
    const html = md.render(src || '');
    return DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
        ADD_ATTR: ['target', 'rel', 'type', 'checked', 'disabled', 'style', 'aria-hidden', 'tabindex'],
    });
}

export { md };