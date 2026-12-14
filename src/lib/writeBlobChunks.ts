export interface BlobChunkSink {
 encode:(chunk:Blob)=>Promise<string>;
 write:(data:string,first:boolean)=>Promise<unknown>;
}
// Keep bridge messages bounded without coupling chunk handling to a native plugin.
export async function writeBlobChunks(blob:Blob,sink:BlobChunkSink) {
 const chunkSize=768*1024;
 if(!blob.size){await sink.write('',true);return;}
 for(let offset=0;offset<blob.size;offset+=chunkSize){
  const data=await sink.encode(blob.slice(offset,Math.min(offset+chunkSize,blob.size)));
  await sink.write(data,offset===0);
 }
}
