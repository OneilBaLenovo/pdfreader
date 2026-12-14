import { it } from 'node:test';
import assert from 'node:assert/strict';
import { withTimeout } from '@/lib/withTimeout';
it('returns a completed task without waiting for the timeout',async()=>{
 assert.equal(await withTimeout(Promise.resolve('ready'),100,'Timed out'),'ready');
});
it('turns a stalled task into an actionable error',async()=>{
 await assert.rejects(withTimeout(new Promise<void>(()=>undefined),15,'Close other tabs and retry'),/Close other tabs and retry/);
});
it('preserves the original failure',async()=>{
 await assert.rejects(withTimeout(Promise.reject(new Error('Storage denied')),100,'Timed out'),/Storage denied/);
});
