// 代码高亮：Shiki + JS 正则引擎 + css-variables 主题（参考 dsh-plugins/shared/ui-card/app/src/highlight.ts）。
// 约束：单产物自包含，不能有 .wasm 外链 → 用 JS 正则引擎，不碰 oniguruma；
// 只按子路径引 core / engine / 语法，不引 shiki 根入口（根入口会带进全部语法与主题懒加载表）。
// 颜色全部落到 --shiki-* CSS 变量，亮/暗由 index.css 切换；任何失败退回纯文本。
import { createHighlighterCoreSync, createCssVariablesTheme } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import javascript from 'shiki/langs/javascript.mjs';
import typescript from 'shiki/langs/typescript.mjs';
import python from 'shiki/langs/python.mjs';
import java from 'shiki/langs/java.mjs';
import go from 'shiki/langs/go.mjs';
import shellscript from 'shiki/langs/shellscript.mjs';
import powershell from 'shiki/langs/powershell.mjs';
import json from 'shiki/langs/json.mjs';
import yaml from 'shiki/langs/yaml.mjs';
import html from 'shiki/langs/html.mjs';
import xml from 'shiki/langs/xml.mjs';
import css from 'shiki/langs/css.mjs';
import sql from 'shiki/langs/sql.mjs';
import rust from 'shiki/langs/rust.mjs';
import c from 'shiki/langs/c.mjs';
import cpp from 'shiki/langs/cpp.mjs';
import php from 'shiki/langs/php.mjs';
import ruby from 'shiki/langs/ruby.mjs';
import kotlin from 'shiki/langs/kotlin.mjs';
import dockerfile from 'shiki/langs/dockerfile.mjs';
import toml from 'shiki/langs/toml.mjs';
import diff from 'shiki/langs/diff.mjs';

const THEME = 'mdp-shiki';

const baseTheme = createCssVariablesTheme({
    name: THEME,
    variablePrefix: '--shiki-',
    fontStyle: false,
});

// 关键字加粗（IDEA 风格，参考 highlight.ts 的 keyword.control 加粗；通用语言里 const/function/class
// 属 storage、new/typeof 属 keyword.other，一并加粗；不含 keyword.operator，避免操作符误加粗）
const theme = {
    ...baseTheme,
    tokenColors: [
        ...(baseTheme.tokenColors ?? []),
        { scope: ['keyword.control', 'keyword.other', 'storage'], settings: { fontStyle: 'bold' } },
    ],
};

const LANGS = {
    javascript,
    typescript,
    python,
    java,
    go,
    shellscript,
    powershell,
    json,
    yaml,
    html,
    xml,
    css,
    sql,
    rust,
    c,
    cpp,
    php,
    ruby,
    kotlin,
    dockerfile,
    toml,
    diff,
};

const ALIAS = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    sh: 'shellscript',
    bash: 'shellscript',
    zsh: 'shellscript',
    shell: 'shellscript',
    console: 'shellscript',
    shellsession: 'shellscript',
    yml: 'yaml',
    vue: 'html',
    rs: 'rust',
    'c++': 'cpp',
    cc: 'cpp',
    ps1: 'powershell',
    pwsh: 'powershell',
    ps: 'powershell',
    posh: 'powershell',
    docker: 'dockerfile',
    golang: 'go',
    rb: 'ruby',
    kt: 'kotlin',
};

let highlighter = null;
let broken = false;

function getHighlighter() {
    if (highlighter !== null || broken) {
        return highlighter;
    }
    try {
        highlighter = createHighlighterCoreSync({
            themes: [theme],
            langs: Object.values(LANGS),
            engine: createJavaScriptRegexEngine(),
        });
    } catch (e) {
        broken = true;
        console.warn('[md-preview] shiki 初始化失败，退回纯文本：', e);
    }
    return highlighter;
}

export function resolveLang(lang) {
    const name = (lang || '').trim().toLowerCase();
    if (!name) {
        return null;
    }
    const canonical = ALIAS[name] || name;
    return Object.prototype.hasOwnProperty.call(LANGS, canonical) ? canonical : null;
}

// 返回 shiki 的 <pre> HTML（markdown-it 检测到以 <pre> 开头会原样采用）；认不出语言或失败返回 ''（纯文本）。
export function highlightCode(code, lang) {
    const canonical = resolveLang(lang);
    if (!canonical) {
        return '';
    }
    const h = getHighlighter();
    if (!h) {
        return '';
    }
    try {
        return h.codeToHtml(code, { lang: canonical, theme: THEME });
    } catch (e) {
        console.warn('[md-preview] shiki 高亮失败，退回纯文本：', e);
        return '';
    }
}