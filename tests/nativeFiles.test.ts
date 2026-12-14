import { describe,it } from 'node:test';
import assert from 'node:assert/strict';
import { writeBlobChunks } from '@/lib/writeBlobChunks';
interface Chunk { first:boolean; data:string; }
describe('Bounded Android file bridge chunks',()=>{
 it('reconstructs binary bytes exactly across chunk boundaries',async()=>{
  const calls:Chunk[]=[],bytes=Uint8Array.from({length:768*1024*2+7},(_,index)=>index%256);
  await writeBlobChunks(new Blob([bytes]),{
   encode:async chunk=>Buffer.from(await chunk.arrayBuffer()).toString('base64'),
   write:async(data,first)=>{calls.push({data,first});},
  });
  assert.deepEqual(calls.map(call=>call.first),[true,false,false]);
  const decoded=calls.map(call=>Buffer.from(call.data,'base64'));
  assert.ok(decoded.every(chunk=>chunk.byteLength<=768*1024));
  assert.ok(Buffer.concat(decoded).equals(Buffer.from(bytes)));
 });
 it('creates an empty copy without encoding',async()=>{
  const calls:Chunk[]=[];
  await writeBlobChunks(new Blob(),{
   encode:async()=>{assert.fail('An empty file must not be encoded');},
   write:async(data,first)=>{calls.push({data,first});},
  });
  assert.deepEqual(calls,[{data:'',first:true}]);
 });
});
