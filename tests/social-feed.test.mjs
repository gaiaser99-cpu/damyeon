import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler, {parseBlog,safeUrl} from '../netlify/functions/social-feed.mjs';
test('RSS handles CDATA, image, entities and unsafe links', () => {
 const items=parseBlog('<rss><channel><item><title><![CDATA[A &amp; B]]></title><link>https://blog.naver.com/example/1</link><description><![CDATA[Hello <b>world</b><img src="https://blogthumb.pstatic.net/a.jpg?x=1&amp;y=2">]]></description><pubDate>invalid</pubDate></item><item><link>javascript:alert(1)</link></item></channel></rss>');
 assert.equal(items.length,1); assert.equal(items[0].title,'A & B'); assert.equal(items[0].excerpt,'Hello world'); assert.equal(items[0].image,'https://blogthumb.pstatic.net/a.jpg?x=1&y=2'); assert.equal(items[0].date,'');
 assert.equal(safeUrl('https://pstatic.net.evil.com/a',['pstatic.net']),'');
 assert.throws(()=>parseBlog('<html>error</html>'));
});
test('method restriction',async()=>{assert.equal((await handler(new Request('https://example.com',{method:'POST'}))).status,405)});
test('provider failure is isolated and secrets are not returned',async()=>{
 const original=globalThis.fetch, token=process.env.INSTAGRAM_ACCESS_TOKEN, id=process.env.INSTAGRAM_USER_ID;
 process.env.INSTAGRAM_ACCESS_TOKEN='test-secret'; process.env.INSTAGRAM_USER_ID='123';
 globalThis.fetch=async url=>{if(String(url).includes('naver.com'))throw new Error('offline');return Response.json({data:[{caption:'Caption',media_type:'VIDEO',thumbnail_url:'https://a.cdninstagram.com/a.jpg',permalink:'https://www.instagram.com/p/example/',timestamp:'2026-10-27T00:00:00Z'}]})};
 try{const r=await handler(new Request('https://example.com'));const text=await r.text();const d=JSON.parse(text);assert.equal(d.blog.status,'unavailable');assert.equal(d.instagram.items.length,1);assert.ok(d.instagram.items[0].image);assert.ok(!text.includes('test-secret'));}
 finally{globalThis.fetch=original;if(token===undefined)delete process.env.INSTAGRAM_ACCESS_TOKEN;else process.env.INSTAGRAM_ACCESS_TOKEN=token;if(id===undefined)delete process.env.INSTAGRAM_USER_ID;else process.env.INSTAGRAM_USER_ID=id;}
});
