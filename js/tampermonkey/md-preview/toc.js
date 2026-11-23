export function slugify(text) {
    const slug = (text || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w\u4e00-\u9fa5-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    return slug || 'section';
}

export function buildToc(article, nav) {
    const heads = article.querySelectorAll('h1, h2, h3');
    nav.innerHTML = '';
    if (!heads.length) {
        nav.style.display = 'none';
        return;
    }

    const used = {};
    const ul = document.createElement('ul');
    heads.forEach((h) => {
        let id = slugify(h.textContent);
        if (used[id] != null) {
            used[id] += 1;
            id += '-' + used[id];
        } else {
            used[id] = 0;
        }
        h.id = id;

        const li = document.createElement('li');
        li.className = 'mdp-toc-' + h.tagName.toLowerCase();
        const a = document.createElement('a');
        a.href = '#' + id;
        a.textContent = h.textContent;
        a.addEventListener('click', (e) => {
            e.preventDefault();
            h.scrollIntoView({ behavior: 'smooth', block: 'start' });
            history.replaceState(null, '', '#' + id);
        });
        li.appendChild(a);
        ul.appendChild(li);
    });

    const title = document.createElement('div');
    title.className = 'mdp-toc-title';
    title.textContent = '目录';
    nav.appendChild(title);
    nav.appendChild(ul);
}