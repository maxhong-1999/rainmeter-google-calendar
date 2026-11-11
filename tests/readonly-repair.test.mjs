import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCalendarFeedStore } from '../@Resources/calendar-feed-store.mjs';
import { loadCalendarFeedText } from '../@Resources/calendar-feed-loader.mjs';
import { createFeedRetryController } from '../@Resources/calendar-feed-retry.mjs';
const feeds=[{source:'personal',path:'personal.ics'},{source:'holidays',path:'holidays.ics'}];
const valid='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n';
const parse=text=>{if(text==='bad')throw new Error('invalid');return new Map([['2026-11-11',[{title:text,allDay:true,startMs:1}]]]);};
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('read-only active files contain no editor or authorization bridge',()=>{
 const js=read('@Resources/calendar.js'), html=read('@Resources/calendar.html'), ini=read('GoogleCalendar.ini');
 assert.doesNotMatch(js,/calendar-editor|editor\.|CalendarBridge/);
 assert.doesNotMatch(html,/id="(?:calendar-editor|add-event|editor-[^"]*)"/);
 assert.doesNotMatch(ini,/MeasureCalendarBridge|CalendarBridge\.ps1/);
 assert.match(js,/document\.addEventListener\('dblclick'/);
 assert.match(js,/applySnapshot\(feedStore\.snapshot\(state\.year, state\.monthIndex\)\)/);
 assert.match(ini,/OnConnectErrorAction=.*markCalendarFeedError\('personal'\)/);
 assert.match(ini,/OnConnectErrorAction=.*markCalendarFeedError\('holidays'\)/);
 assert.match(ini,/calendar\/r\?authuser=#GoogleAccount#/);
 assert.doesNotMatch(ini,/calendar\/u\/0/);
 assert.match(html,/calendar\.js\?v=1\.3\.2/);
});

test('a restart while offline preserves validated events from both feeds',async()=>{
 const storage=memory(); const first=createCalendarFeedStore(feeds,parse,{storage});
 await first.reloadMonth(2026,10,async f=>f.source+' known good');
 const restarted=createCalendarFeedStore(feeds,parse,{storage});
 const snapshot=await restarted.reloadMonth(2026,10,async()=>{throw new Error('offline')});
 assert.equal(snapshot.sync,'error'); assert.deepEqual(snapshot.cachedSources,['personal','holidays']);
 assert.equal(snapshot.eventsByDay.get('2026-11-11').length,2);
});

test('bad or inaccessible storage does not replace a valid live calendar',async()=>{
 const storage={getItem:()=>{throw new Error('blocked')},setItem:()=>{throw new Error('full')}};
 const store=createCalendarFeedStore(feeds,parse,{storage});
 assert.equal((await store.reloadMonth(2026,10,async()=> 'good')).sync,'synced');
 const failed=await store.reloadMonth(2026,10,async()=> 'bad');
 assert.equal(failed.eventsByDay.get('2026-11-11')[0].title,'good');
 assert.equal(failed.sync,'error');
});

test('newer completed reads cannot be overwritten by an older response',async()=>{
 const store=createCalendarFeedStore([feeds[0]],parse); let resolve;
 const older=store.reloadMonth(2026,10,()=>new Promise(r=>resolve=r));
 await store.reloadMonth(2026,10,async()=> 'new'); resolve('old'); await older;
 assert.equal(store.snapshot(2026,10).eventsByDay.get('2026-11-11')[0].title,'new');
});

test('transport failure persists until a real download success',async()=>{
 const store=createCalendarFeedStore(feeds,parse); await store.reloadMonth(2026,10,async()=> 'good');
 store.markFeedError('personal'); assert.equal(store.snapshot(2026,10).sync,'partial-error');
 await store.reloadMonth(2026,10,async()=> 'good'); assert.equal(store.snapshot(2026,10).sync,'partial-error');
 store.markFeedSuccess('personal'); assert.equal(store.snapshot(2026,10).sync,'synced');
});

test('partial file and HTTP failure are retried before accepting a complete calendar',async()=>{
 let calls=0; const delays=[];
 const text=await loadCalendarFeedText(feeds[0],{wait:async ms=>delays.push(ms),fetchText:async()=>{
  calls++;return {ok:calls!==1,text:async()=>calls===2?'BEGIN:VCALENDAR':valid};
 }});
 assert.equal(text,valid); assert.equal(calls,3); assert.deepEqual(delays,[250,1000]);
});

test('HTML, truncated or parser-invalid data are rejected after bounded attempts',async()=>{
 for(const text of ['<html>error</html>','BEGIN:VCALENDAR\n',valid]){
  let calls=0; await assert.rejects(loadCalendarFeedText(feeds[0],{wait:async()=>{},fetchText:async()=>({ok:true,text:async()=>{calls++;return text}}),validate:()=>{throw new Error('parse')}}));
  assert.equal(calls,3);
 }
});

test('a hung local read is aborted instead of blocking refresh forever',async()=>{
 let aborts=0; await assert.rejects(loadCalendarFeedText(feeds[0],{timeoutMs:5,wait:async()=>{},fetchText:(_,options)=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>{aborts++;reject(new Error('aborted'))}))}));
 assert.equal(aborts,3);
});

test('retries back off, deduplicate, recover missing callbacks and stop on success',()=>{
 const timers=new Map(), calls=[],delays=[]; let serial=0;
 const retry=createFeedRetryController({sources:['personal'],requestRefresh:s=>calls.push(s),setTimer:(fn,ms)=>{const id=++serial;timers.set(id,fn);delays.push(ms);return id},clearTimer:id=>timers.delete(id)});
 retry.failed('personal');retry.failed('personal');retry.failed('not-a-feed');assert.equal(timers.size,1);
 for(let i=0;i<7;i++){const [id,fn]=timers.entries().next().value;timers.delete(id);fn();}
 assert.deepEqual(delays,[15000,30000,60000,120000,240000,300000,300000,300000]);
 assert.equal(calls.length,7);retry.succeeded('personal');assert.equal(timers.size,0);
 retry.failed('personal');assert.equal(delays.at(-1),15000);retry.dispose();assert.equal(timers.size,0);
 retry.failed('personal');assert.equal(timers.size,0);
});
