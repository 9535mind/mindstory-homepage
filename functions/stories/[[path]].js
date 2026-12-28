// 「수업 이야기」 목록(/stories/), 글(/stories/<번호>), 사진(/stories/photo/<번호>), 첫 화면에 보일 최근 글(/stories/latest)
// 공개하기로 한 글만 담긴 저장소(STORIES)를 읽기만 한다. 싣고 내리는 일은 수업 기록 어플(report.mindstory.kr)에서 한다.
const SITE = 'https://mindstory.kr';
const PER = 12;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lines = (s) => esc(s).replace(/\n/g, '<br>');
const day = (d) => { const [y, m, n] = d.split('-').map(Number); return `${y}년 ${m}월 ${n}일`; };

const HEAD = {
  'cache-control': 'no-cache', // 어플에서 내리면 곧바로 사라지게 한다
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
};
const send = (body, type, status = 200, more) => new Response(body, { status, headers: { ...HEAD, 'content-type': type, ...more } });

function page({ title, desc, path, image, body, status = 200 }) {
  const url = SITE + path;
  return send(`<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#642828">
  <title>${esc(title)} | 마인드스토리</title>
  <meta name="description" content="${esc(desc)}">
  ${status === 200 ? `<link rel="canonical" href="${esc(url)}">` : '<meta name="robots" content="noindex">'}
  <meta property="og:site_name" content="마인드스토리">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${esc(SITE + (image || '/assets/blog-cover.jpg'))}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/stories.css?v=20261228a">
</head>
<body>
<a class="skip" href="#main">본문으로 바로가기</a>
<header class="st-top"><div class="st-wrap"><a class="st-brand" href="/"><b>M</b><span>마인드스토리</span></a><nav aria-label="주 메뉴"><a href="/">홈</a><a href="/stories/" aria-current="page">수업 이야기</a><a href="https://blog.naver.com/sanj2100" target="_blank" rel="noopener">블로그</a><a href="/#contact-info">문의</a></nav></div></header>
<main id="main">${body}</main>
<footer class="st-foot"><div class="st-wrap"><p>함께할 수업을 이야기해 주세요. <a href="tel:0629599535">062-959-9535</a></p><p>(주)마인드스토리, 광주광역시 광산구 임방울대로 356, 404호</p></div></footer>
</body>
</html>`, 'text/html; charset=utf-8', status);
}

const card = (x) => `<li><a href="/stories/${esc(x.id)}">${x.cover ? `<img src="/stories/photo/${esc(x.cover)}" alt="" loading="lazy">` : '<span class="st-blank" aria-hidden="true">M</span>'}<span class="st-card"><time datetime="${esc(x.day)}">${day(x.day)}</time><strong>${esc(x.title)}</strong><span>${esc(x.sum)}</span></span></a></li>`;

async function list(db, no) {
  const { results } = await db.prepare('SELECT id, title, sum, day, cover FROM story ORDER BY day DESC, at DESC LIMIT ? OFFSET ?').bind(PER + 1, (no - 1) * PER).all();
  if (!results.length && no > 1) return none();
  const more = results.length > PER, path = no > 1 ? `/stories/?page=${no}` : '/stories/';
  return page({
    title: '수업 이야기', desc: '마인드스토리 선생님들이 교실에서 만난 배움과 마음의 순간을 전합니다.', path,
    body: `<div class="st-wrap"><div class="st-head"><h1>수업 이야기</h1><p>선생님들이 교실에서 만난 배움과 마음의 순간을 전합니다.</p></div>
${results.length ? `<ul class="st-list">${results.slice(0, PER).map(card).join('')}</ul>` : '<p class="st-none">첫 이야기를 준비하고 있습니다.</p>'}
${no > 1 || more ? `<nav class="st-pages" aria-label="쪽 넘기기">${no > 1 ? `<a href="/stories/${no > 2 ? `?page=${no - 1}` : ''}">새 이야기</a>` : ''}${more ? `<a href="/stories/?page=${no + 1}">지난 이야기</a>` : ''}</nav>` : ''}</div>`,
  });
}

const block = (b) => (b.t === 'h' ? `<h2>${esc(b.v)}</h2>` : b.t === 'q' ? `<blockquote>${lines(b.v)}</blockquote>`
  : b.t === 'img' ? `<figure><img src="/stories/photo/${esc(b.id)}" alt="${esc(b.v)}"></figure>` : `<p>${lines(b.v)}</p>`);

async function one(db, id) {
  const x = await db.prepare('SELECT id, title, sum, day, cover, tags, body FROM story WHERE id = ?').bind(id).first();
  if (!x) return none();
  const tags = JSON.parse(x.tags);
  return page({
    title: x.title, desc: x.sum, path: `/stories/${x.id}`, image: x.cover && `/stories/photo/${x.cover}`,
    body: `<article class="st-post"><header><time datetime="${esc(x.day)}">${day(x.day)}</time><h1>${esc(x.title)}</h1></header>
<div class="st-body">${JSON.parse(x.body).map(block).join('\n')}</div>
${tags.length ? `<ul class="st-tags" aria-label="관련 낱말">${tags.map((t) => `<li>#${esc(t)}</li>`).join('')}</ul>` : ''}
<p class="st-back"><a href="/stories/">다른 수업 이야기 보기</a></p></article>`,
  });
}

const none = () => page({ title: '글을 찾을 수 없습니다', desc: '', path: '/stories/', status: 404, body: '<div class="st-wrap st-head"><h1>글을 찾을 수 없습니다</h1><p>내려진 글이거나 주소가 바뀌었습니다.</p><p class="st-back"><a href="/stories/">수업 이야기 보기</a></p></div>' });

async function photo(db, id, request) {
  const tag = `"${id}"`;
  if (request.headers.get('if-none-match') === tag && (await db.prepare('SELECT 1 AS y FROM photo WHERE id = ?').bind(id).first()))
    return new Response(null, { status: 304, headers: { ...HEAD, etag: tag } });
  const x = await db.prepare('SELECT data FROM photo WHERE id = ?').bind(id).first();
  if (!x) return send('사진이 없습니다.', 'text/plain; charset=utf-8', 404);
  const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(x.data) : Uint8Array.from(atob(x.data), (c) => c.charCodeAt(0));
  return send(bytes, 'image/jpeg', 200, { etag: tag });
}

export async function onRequestGet({ env, params, request }) {
  const p = params.path || [], db = env.STORIES;
  const latest = p[0] === 'latest' && p.length === 1;
  try {
    if (!db) throw new Error('STORIES 저장소가 이어지지 않았습니다');
    if (latest) {
      const { results } = await db.prepare('SELECT id, title, day, cover FROM story ORDER BY day DESC, at DESC LIMIT 3').all();
      return send(JSON.stringify(results), 'application/json; charset=utf-8');
    }
    if (!p.length) return await list(db, Math.min(Math.max(parseInt(new URL(request.url).searchParams.get('page'), 10) || 1, 1), 1000));
    if (p.length === 2 && p[0] === 'photo') return await photo(db, p[1], request);
    return p.length === 1 ? await one(db, p[0]) : none();
  } catch (e) {
    console.error(e);
    if (latest) return send('[]', 'application/json; charset=utf-8');
    return page({ title: '수업 이야기', desc: '', path: '/stories/', status: 503, body: '<div class="st-wrap st-head"><h1>수업 이야기</h1><p>잠시 글을 불러오지 못하고 있습니다. 조금 뒤에 다시 열어 주세요.</p></div>' });
  }
}
