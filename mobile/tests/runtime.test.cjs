const test = require('node:test');
const assert = require('node:assert/strict');
let runtime;
test.before(async () => { runtime = await import('../lib/runtime.ts'); });
test('LAN endpoints derive from Expo host without contacting a cloud fallback', () => {
  assert.deepEqual(runtime.localEndpoints('192.168.1.42:8081'), { apiUrl: 'http://192.168.1.42:8080', authHost: '192.168.1.42:9099' });
  assert.deepEqual(runtime.localEndpoints(undefined, 'http://10.1.1.2:8080/', '10.1.1.2:9099'), { apiUrl: 'http://10.1.1.2:8080', authHost: '10.1.1.2:9099' });
  assert.throws(() => runtime.localEndpoints(), /LAN/);
  assert.throws(() => runtime.localEndpoints('192.168.1.42:8081', 'https://backend.rwikistat.my.id'), /lokal/);
});
test('backend media URLs are usable from the physical phone', () => {
  assert.equal(runtime.resolveMedia('/files/forum/test.jpg', 'http://192.168.1.42:8080'), 'http://192.168.1.42:8080/files/forum/test.jpg');
  assert.equal(runtime.resolveMedia('http://localhost:8080/files/a.pdf', 'http://192.168.1.42:8080'), 'http://192.168.1.42:8080/files/a.pdf');
  assert.equal(runtime.resolveMedia('https://old.example.com/a.pdf', 'http://192.168.1.42:8080'), '');
});
test('each API request obtains the current ID token and multipart keeps its generated boundary', async () => {
  const seen = [];
  let token = 0;
  const client = runtime.createApiFetch('http://10.1.1.2:8080', async () => `token-${++token}`, async (url, init) => { seen.push({url, init}); return new Response('{}'); });
  await client('/api/auth/me', {method:'POST'});
  const body = new FormData(); body.append('title','Test');
  await client('/api/forum', {method:'POST', body});
  assert.equal(seen[0].init.headers.get('Authorization'), 'Bearer token-1');
  assert.equal(seen[1].init.headers.get('Authorization'), 'Bearer token-2');
  assert.equal(seen[1].init.headers.has('Content-Type'), false);
  assert.equal(seen[1].init.body, body);
});
test('request errors preserve the server Indonesian error and status', async () => {
  const client = runtime.createApiFetch('http://10.1.1.2:8080', async () => 'id-token', async () => new Response(JSON.stringify({error:'Kuota habis'}), {status:429}));
  await assert.rejects(client('/api/chatbot/chat'), error => error.status === 429 && error.message === 'Kuota habis');
});
test('forum pagination loads later results for global search, sorts, bookmarks and profile posts', async () => {
  const pages = [];
  const results = await runtime.collectPages(async page => { pages.push(page); return {forumData:[{id:`post-${page}`}],currentPage:page,totalPages:3}; }, 'forumData');
  assert.deepEqual(pages,[1,2,3]);
  assert.deepEqual(results.map(post=>post.id),['post-1','post-2','post-3']);
  assert.deepEqual(await runtime.collectPages(async () => ({bookmarks:[],currentBookmarkPage:1,totalBookmarkPages:0}), 'bookmarks'), []);
});
test('slow API requests abort with an actionable Indonesian message', async () => {
  const client = runtime.createApiFetch('http://10.1.1.2:8080', async () => 'id-token', async (_url, init) => new Promise((resolve,reject) => {
    const timer = setTimeout(() => resolve(new Response('{}')), 30);
    init.signal.addEventListener('abort', () => {clearTimeout(timer); reject(new DOMException('Aborted','AbortError'));});
  }), 5);
  await assert.rejects(client('/api/compiler/newshiny'), /batas waktu/);
});

test('public lessons and registration work without a token while protected actions require an account',async()=>{
  let request;
  const transport=async(url,init)=>{request={url,init};return new Response('{}');};
  const publicClient=runtime.createApiFetch('http://10.1.1.2:8080',async()=>null,transport,45000,false);
  await publicClient('/api/learning/catalog');assert.equal(request.init.headers.has('Authorization'),false);
  const privateClient=runtime.createApiFetch('http://10.1.1.2:8080',async()=>null,transport);
  await assert.rejects(privateClient('/api/practice/run'),/Masuk/);
});
test('network failures have a useful LAN recovery message',async()=>{
  const client=runtime.createApiFetch('http://10.1.1.2:8080',async()=>'token',async()=>{throw new TypeError('Network request failed');});
  await assert.rejects(client('/api/forum'),/Wi-Fi/);
});
