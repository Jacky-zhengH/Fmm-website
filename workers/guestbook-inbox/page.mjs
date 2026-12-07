export function inboxPage(nonce, role) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <meta name="theme-color" content="#141c29">
  <title>留言收件箱 · 深夜来信</title>
  <style nonce="${nonce}">
    * { box-sizing: border-box; }
    :root { color-scheme: dark; font-family: system-ui, "Microsoft YaHei", sans-serif; color: #f0e7d5; background: #141c29; }
    body { margin: 0; min-height: 100vh; background: radial-gradient(ellipse at 35% 0, #263448 0, #141c29 60%); }
    .masthead, main { max-width: 56rem; margin-inline: auto; padding-inline: clamp(1rem, 5vw, 3rem); }
    .masthead { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-block: 1.25rem; border-bottom: 1px solid #c5a9784d; }
    .brand { color: #e1c89a; text-decoration: none; letter-spacing: .12em; }
    .mode, .status, time { color: #c2bdaf; font-size: .875rem; }
    main { padding-top: clamp(1.5rem, 6vw, 3rem); padding-bottom: 3rem; }
    .heading, .actions, .note-meta, .paging { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; }
    .heading, .paging { justify-content: space-between; }
    h1 { margin: 0; font: 600 clamp(2rem, 7vw, 3.2rem)/1.25 "Songti SC", SimSun, Georgia, serif; letter-spacing: .03em; }
    button, .action { min-height: 2.6rem; padding: .45rem .85rem; border: 1px solid #c7ad78; border-radius: .25rem; color: #e9d7b8; background: none; font: inherit; text-decoration: none; cursor: pointer; }
    .action { display: inline-flex; align-items: center; }
    button:hover:not(:disabled), .action:hover { background: #e4c1812b; }
    button:disabled { opacity: .5; cursor: default; }
    a:focus-visible, button:focus-visible { outline: 2px solid #e0ab61; outline-offset: 3px; }
    .status { min-height: 1.4em; margin: 1.15rem 0; }
    .notes { display: grid; gap: .85rem; }
    .note { padding: .95rem 1.1rem; border-radius: .25rem; border-left: .25rem solid #b88351; color: #342931; background: #f5ead5; box-shadow: 0 5px 14px #10141d91; }
    .note-meta { gap: .5rem 1rem; }
    .note-meta strong, .note-body { overflow-wrap: anywhere; }
    .note-meta .badge { font-size: .8rem; color: #604627; background-color: #e7d6b9; padding: .15rem .55rem; border-radius: .2rem; }
    time { color: #65594f; margin-inline-start: auto; }
    .note-body { white-space: pre-wrap; line-height: 1.65; margin: .65rem 0 .2rem; }
    .note button { color: #523925; border-color: #a8804b; margin-top: .55rem; }
    .note button:hover:not(:disabled) { background: #e6d2af; }
    .paging { margin-top: 1.2rem; justify-content: flex-end; }
    @media (max-width: 30rem) { .heading { align-items: flex-start; flex-direction: column; } time { margin-inline-start: 0; } }
  </style>
</head>
<body>
  <header class="masthead">
    <a class="brand" href="https://fmm-website.pages.dev/">深夜来信</a>
    <span class="mode">${role === 'owner' ? '站长管理' : '只读访问'}</span>
  </header>
  <main>
    <div class="heading">
      <h1>留言收件箱</h1>
      <div class="actions">
        <button type="button" id="refresh">刷新留言</button>
        ${role === 'owner' ? '<a class="action" href="/api/export" download>导出 JSON</a>' : ''}
      </div>
    </div>
    <p id="status" class="status" role="status">正在读取留言…</p>
    <section id="notes" class="notes" aria-label="留言列表"></section>
    <nav class="paging" aria-label="按时间翻页">
      <button type="button" id="previous" disabled>上一页</button>
      <span id="page" class="mode">第 1 页</span>
      <button type="button" id="next" disabled>下一页</button>
    </nav>
    <noscript>请开启 JavaScript 读取留言。</noscript>
  </main>
  <script nonce="${nonce}">
    const status = document.querySelector('#status');
    const notes = document.querySelector('#notes');
    const previous = document.querySelector('#previous');
    const next = document.querySelector('#next');
    const refresh = document.querySelector('#refresh');
    const page = document.querySelector('#page');
    const visibility = { received: '私下留言', pending: '申请公开 · 待审核', published: '已公开', hidden: '已隐藏' };
    const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai' });
    let pages = [null];
    let nextCursor = null;
    let loading = false;
    let moderating = false;

    function updateButtons() {
      const busy = loading || moderating;
      previous.disabled = busy || pages.length < 2;
      next.disabled = busy || !nextCursor;
      refresh.disabled = busy;
      notes.querySelectorAll('button').forEach(button => { button.disabled = busy; });
    }

    function notice(response) {
      if (response.status === 401 || response.status === 403 || response.redirected) return '访问状态已失效，请刷新整个页面重新验证。';
      if (response.status === 409) return '这条留言的状态已有变化，请刷新列表。';
      return '收件箱暂时无法访问，请稍后重试。';
    }

    function element(tag, content, className) {
      const node = document.createElement(tag);
      if (content !== undefined) node.textContent = content;
      if (className) node.className = className;
      return node;
    }

    async function moderate(id, state) {
      if (moderating || loading) return;
      moderating = true;
      updateButtons();
      status.textContent = '正在保存…';
      try {
        const response = await fetch('/api/messages/' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok || response.redirected) throw new Error(notice(response));
        await load(pages);
      } catch (error) {
        status.textContent = error.name === 'Error' ? error.message : '保存未完成，请刷新列表查看最新状态。';
      } finally {
        moderating = false;
        updateButtons();
      }
    }

    function renderMessage(message, role) {
      const note = element('article', undefined, 'note');
      const meta = element('header', undefined, 'note-meta');
      const time = new Date(message.createdAt);
      const dateLabel = element('time', dateFormat.format(time));
      dateLabel.dateTime = time.toISOString();
      meta.append(element('strong', message.nickname || '匿名'), element('span', visibility[message.state] || '已投递', 'badge'), dateLabel);
      note.append(meta, element('p', message.body, 'note-body'));
      if (role === 'owner' && message.visibility === 'public') {
        const published = message.state === 'published';
        const button = element('button', published ? '隐藏便签' : '公开便签');
        button.type = 'button';
        button.addEventListener('click', () => moderate(message.id, published ? 'hidden' : 'published'));
        note.append(button);
      }
      return note;
    }

    async function load(target) {
      if (loading) return;
      loading = true;
      updateButtons();
      notes.setAttribute('aria-busy', 'true');
      status.textContent = '正在读取留言…';
      try {
        const cursor = target.at(-1);
        const url = '/api/messages' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '');
        const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!response.ok || response.redirected) throw new Error(notice(response));
        const data = await response.json();
        const cards = data.messages.map(message => renderMessage(message, data.role));
        notes.replaceChildren(...cards);
        pages = target;
        nextCursor = data.nextCursor;
        page.textContent = '第 ' + pages.length + ' 页';
        status.textContent = cards.length ? '最新的留言在前 · 北京时间' : '这一页还没有留言。';
      } catch (error) {
        status.textContent = error.name === 'Error' ? error.message : '留言未能加载，请再次刷新。';
      } finally {
        loading = false;
        notes.removeAttribute('aria-busy');
        updateButtons();
      }
    }

    previous.addEventListener('click', () => load(pages.slice(0, -1)));
    next.addEventListener('click', () => load([...pages, nextCursor]));
    refresh.addEventListener('click', () => load([null]));
    load([null]);
  </script>
</body>
</html>`
}
