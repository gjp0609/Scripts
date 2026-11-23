// ==UserScript==
// @name         * Markdown 预览
// @namespace    https://github.com/gjp0609/Scripts/
// @version      261123.1740
// @description  给 .md 结尾的网址默认启用 Markdown 渲染预览（GFM/代码高亮/TOC/Mermaid 图表/KaTeX 公式/预览源码切换/深色模式），自包含无外部依赖。
// @author       noif
// @include      /^https?:\/\/.*\.md([?#].*)?$/i
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

import './index.css';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';
import { renderMarkdown } from './markdown.js';
import { buildToc } from './toc.js';
import { createUI } from './ui.js';

(function () {
    'use strict';

    const TAG = '[md-preview]';

    function shouldRender() {
        if (!/\.md$/i.test(location.pathname)) {
            return false;
        }
        const ct = (document.contentType || '').toLowerCase();
        if (/^text\/(plain|markdown|x-markdown)/.test(ct)) {
            return true;
        }
        if (ct === 'text/html') {
            const b = document.body;
            if (!b) {
                return false;
            }
            // 仅一个 pre 的纯文本包装才渲染；GitHub/GitLab 等已渲染富页面跳过
            return b.querySelectorAll('pre').length === 1 && b.children.length <= 1;
        }
        return false;
    }

    if (!shouldRender()) {
        return;
    }

    const pre = document.querySelector('pre');
    const raw = pre ? pre.textContent : document.body.innerText || '';
    const filename = decodeURIComponent(location.pathname.split('/').pop() || 'Markdown');

    const root = document.createElement('div');
    root.id = 'mdp-root';
    const layout = document.createElement('div');
    layout.id = 'mdp-layout';
    const toc = document.createElement('nav');
    toc.id = 'mdp-toc';
    const article = document.createElement('article');
    article.id = 'mdp-article';
    article.className = 'markdown-body';
    const source = document.createElement('pre');
    source.id = 'mdp-source';
    source.textContent = raw;
    source.hidden = true;

    article.innerHTML = renderMarkdown(raw);

    layout.appendChild(toc);
    layout.appendChild(article);
    layout.appendChild(source);
    root.appendChild(layout);

    document.body.style.margin = '0';
    if (pre) {
        pre.remove();
    }
    document.body.appendChild(root);

    buildToc(article, toc);

    // Mermaid：收集 ```mermaid 代码块，按主题渲染为 SVG，主题切换时重渲染
    let mermaidSeq = 0;
    const mermaidItems = [];
    async function renderMermaid(themeName) {
        if (!mermaidItems.length) {
            article.querySelectorAll('code.language-mermaid').forEach((code) => {
                const preEl = code.closest('pre') || code;
                mermaidItems.push({ src: code.textContent, node: preEl });
            });
        }
        if (!mermaidItems.length) {
            return;
        }
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: themeName === 'dark' ? 'dark' : 'default',
            fontFamily: 'inherit',
        });
        for (const item of mermaidItems) {
            const id = 'mdp-mermaid-' + mermaidSeq++;
            try {
                const { svg } = await mermaid.render(id, item.src);
                const wrap = document.createElement('div');
                wrap.className = 'mdp-mermaid';
                wrap.innerHTML = svg;
                if (item.node && item.node.parentNode) {
                    item.node.replaceWith(wrap);
                    item.node = wrap;
                }
            } catch (e) {
                console.warn(TAG, 'mermaid render failed', e);
                if (item.node) {
                    item.node.classList.add('mdp-mermaid-error');
                }
            }
        }
    }

    createUI({
        root,
        layout,
        article,
        source,
        toc,
        filename,
        onThemeChange: (t) => {
            renderMermaid(t);
        },
    });

    const h1 = article.querySelector('h1');
    document.title = (h1 ? h1.textContent : filename) + ' · Markdown';

    if (location.hash) {
        try {
            const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (el) {
                el.scrollIntoView();
            }
        } catch (e) {
            /* 非法锚点忽略 */
        }
    }

    console.log(TAG, 'rendered', { filename, length: raw.length, contentType: document.contentType });
})();