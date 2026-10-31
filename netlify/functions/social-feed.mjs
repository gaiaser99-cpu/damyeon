import { XMLParser, XMLValidator } from 'fast-xml-parser';
import * as he from 'he';
const clean = v => he.decode(String(v ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
export function safeUrl(value, hosts) {
  try { const u = new URL(value); return u.protocol === 'https:' && hosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h)) ? u.href : ''; } catch { return ''; }
}
export function parseBlog(xml) {
  if (XMLValidator.validate(xml) !== true) throw new Error('Invalid RSS');
  const channel = new XMLParser({processEntities:false}).parse(xml)?.rss?.channel;
  if (!channel) throw new Error('Missing RSS channel');
  return (channel.item ? [channel.item].flat() : []).slice(0,6).map(item => {
    const description = String(item.description ?? '');
    const image = description.match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    const date = new Date(item.pubDate);
    return {title:clean(item.title), excerpt:clean(description).slice(0,140), url:safeUrl(item.link,['blog.naver.com']), image:safeUrl(he.decode(image || ''),['pstatic.net','naver.net']), date:Number.isNaN(+date) ? '' : date.toISOString()};
  }).filter(item => item.url);
}
async function get(url, options = {}) {
  const response = await fetch(url, {...options, signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Upstream unavailable');
  return response;
}
async function blog() { return parseBlog(await (await get('https://rss.blog.naver.com/damyeon_counselling.xml')).text()); }
async function instagram() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN, id = process.env.INSTAGRAM_USER_ID;
  if (!token || !id) return null;
  if (!/^\d+$/.test(id)) throw new Error('Invalid account ID');
  const url = new URL('https://graph.instagram.com/' + id + '/media');
  url.searchParams.set('fields','id,caption,media_type,media_url,thumbnail_url,permalink,timestamp');
  url.searchParams.set('limit','6');
  const body = await (await get(url,{headers:{Authorization:'Bearer ' + token}})).json();
  if (!Array.isArray(body.data)) throw new Error('Invalid media response');
  return body.data.map(item => ({title:String(item.caption || '담연의 소식').split('\n')[0].slice(0,80),excerpt:String(item.caption || '').slice(0,140),image:safeUrl(item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url,['cdninstagram.com','fbcdn.net']),url:safeUrl(item.permalink,['instagram.com']),date:item.timestamp || ''})).filter(item => item.url);
}
export default async function handler(request) {
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{Allow:'GET'}});
  const results = await Promise.allSettled([blog(),instagram()]);
  const source = r => r.status === 'fulfilled' ? {status:r.value === null ? 'unconfigured' : 'ok',items:r.value || []} : {status:'unavailable',items:[]};
  return Response.json({blog:source(results[0]),instagram:source(results[1])},{headers:{'Cache-Control':'public, max-age=60','Netlify-CDN-Cache-Control':results.some(r => r.status === 'rejected') ? 'public, s-maxage=60' : 'public, s-maxage=3600','X-Content-Type-Options':'nosniff'}});
}

