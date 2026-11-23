const KEY = 'mdp_prefs';
const DEFAULTS = { view: 'preview', theme: 'auto', toc: true };

function loadPrefs() {
    try {
        return Object.assign({}, DEFAULTS, GM_getValue(KEY, {}));
    } catch (e) {
        return Object.assign({}, DEFAULTS);
    }
}

function savePrefs(p) {
    try {
        GM_setValue(KEY, p);
    } catch (e) {
        /* 忽略存储失败 */
    }
}

export function createUI(opts) {
    const { root, layout, article, source, toc, filename } = opts;
    const prefs = loadPrefs();
    const mql = window.matchMedia('(prefers-color-scheme: dark)');

    const bar = document.createElement('div');
    bar.id = 'mdp-toolbar';
    const left = document.createElement('div');
    left.className = 'mdp-bar-left';
    const titleEl = document.createElement('span');
    titleEl.className = 'mdp-bar-title';
    titleEl.textContent = filename || 'Markdown';
    left.appendChild(titleEl);
    const right = document.createElement('div');
    right.className = 'mdp-bar-right';
    const viewBtn = document.createElement('button');
    viewBtn.className = 'mdp-btn';
    const tocBtn = document.createElement('button');
    tocBtn.className = 'mdp-btn';
    tocBtn.textContent = '目录';
    const themeBtn = document.createElement('button');
    themeBtn.className = 'mdp-btn';
    right.appendChild(viewBtn);
    right.appendChild(tocBtn);
    right.appendChild(themeBtn);
    bar.appendChild(left);
    bar.appendChild(right);
    root.insertBefore(bar, root.firstChild);

    function resolvedTheme() {
        return prefs.theme === 'auto' ? (mql.matches ? 'dark' : 'light') : prefs.theme;
    }
    function applyTheme() {
        root.dataset.theme = resolvedTheme();
        if (typeof opts.onThemeChange === 'function') {
            opts.onThemeChange(root.dataset.theme);
        }
    }
    function updateThemeBtn() {
        const label = { auto: '自动', light: '亮色', dark: '暗色' }[prefs.theme];
        themeBtn.textContent = '主题·' + label;
    }
    function applyView() {
        const preview = prefs.view === 'preview';
        article.hidden = !preview;
        source.hidden = preview;
        layout.classList.toggle('mdp-source-mode', !preview);
        viewBtn.textContent = preview ? '源码' : '预览';
        viewBtn.title = preview ? '查看 Markdown 源码' : '查看渲染预览';
        applyToc();
    }
    function applyToc() {
        const show = prefs.view === 'preview' && prefs.toc && toc.children.length > 0;
        toc.style.display = show ? '' : 'none';
        tocBtn.classList.toggle('mdp-active', prefs.toc);
    }
    function toggleView() {
        prefs.view = prefs.view === 'preview' ? 'source' : 'preview';
        savePrefs(prefs);
        applyView();
    }
    function cycleTheme() {
        const order = ['auto', 'light', 'dark'];
        prefs.theme = order[(order.indexOf(prefs.theme) + 1) % order.length];
        savePrefs(prefs);
        applyTheme();
        updateThemeBtn();
    }
    function toggleToc() {
        prefs.toc = !prefs.toc;
        savePrefs(prefs);
        applyToc();
    }

    viewBtn.addEventListener('click', toggleView);
    tocBtn.addEventListener('click', toggleToc);
    themeBtn.addEventListener('click', cycleTheme);
    mql.addEventListener('change', () => {
        if (prefs.theme === 'auto') applyTheme();
    });

    try {
        GM_registerMenuCommand('切换 预览/源码', toggleView);
        GM_registerMenuCommand('切换 主题', cycleTheme);
        GM_registerMenuCommand('开关 目录', toggleToc);
    } catch (e) {
        /* 菜单注册失败不影响页面 */
    }

    applyTheme();
    updateThemeBtn();
    applyView();
    return { toggleView, cycleTheme, toggleToc };
}