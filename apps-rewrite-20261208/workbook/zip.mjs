const encoder=new TextEncoder();
const table=Uint32Array.from({length:256},(_,i)=>{
 let val=i;
 for(let n=0;n<8;n++)val=val&1?0xedb88320^(val>>>1):val>>>1;
 return val;
});
export function crc32(bytes){
 let hash=0xffffffff;
 for(const byte of bytes)hash=table[(hash^byte)&255]^(hash>>>8);
 return (hash^0xffffffff)>>>0;
}

function header(size,values){
 const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
 for(const [offset,width,value] of values){
  if(width===2)view.setUint16(offset,value,true);else view.setUint32(offset,value,true);
 }
 return bytes;
}
export function storedZip(entries){
 if(!entries.length||entries.length>100)throw new TypeError('Too many workbook parts.');
 const body=[],directory=[],seen=new Set();
 let offset=0,directorySize=0;
 for(const [path,raw] of entries){
  if(!/^[\[\]A-Za-z_][\[\]A-Za-z0-9_./-]*$/.test(path)||path.includes('..')||seen.has(path))throw new TypeError('Invalid workbook part.');
  seen.add(path);
  const name=encoder.encode(path),data=typeof raw==='string'?encoder.encode(raw):raw;
  if(!(data instanceof Uint8Array)||data.length>5e6||offset+data.length>20e6)throw new RangeError('Workbook is too large.');
  const crc=crc32(data);
  const local=header(30,[[0,4,0x04034b50],[4,2,20],[6,2,0x800],[12,2,0x21],[14,4,crc],[18,4,data.length],[22,4,data.length],[26,2,name.length]]);
  const central=header(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[14,2,0x21],[16,4,crc],[20,4,data.length],[24,4,data.length],[28,2,name.length],[42,4,offset]]);
  body.push(local,name,data);directory.push(central,name);
  offset+=local.length+name.length+data.length;directorySize+=central.length+name.length;
 }
 const end=header(22,[[0,4,0x06054b50],[8,2,entries.length],[10,2,entries.length],[12,4,directorySize],[16,4,offset]]);
 const bytes=new Uint8Array(offset+directorySize+end.length);
 let cursor=0;
 for(const chunk of [...body,...directory,end]){bytes.set(chunk,cursor);cursor+=chunk.length;}
 return bytes;
}

/** Bounded ZIP directory reader for browser-only workbook intake. */
export function openZip(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>5e6)throw new TypeError('Choose an Excel workbook under 5 MB.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){
  if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}
 }
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw new TypeError('Choose a single Excel workbook.');
 const count=u16(end+10),start=u32(end+16);
 if(!count||count>120||start>=end||u32(end+12)!==end-start)throw new TypeError('Workbook directory is not supported.');
 const decoder=new TextDecoder('utf-8',{fatal:true}),entries=new Map();
 let expanded=0,i=start;
 for(let j=0;j<count;j++){
  if(i+46>end||u32(i)!==0x02014b50)throw new TypeError('Workbook directory is incomplete.');
  const nameLen=u16(i+28),extra=u16(i+30),comment=u16(i+32),flags=u16(i+8),method=u16(i+10);
  const compressed=u32(i+20),size=u32(i+24),crc=u32(i+16),head=u32(i+42);
  if(i+46+nameLen+extra+comment>end||!nameLen||flags&~0x80e||![0,8].includes(method)||head+30>start||compressed>5e6||size>4e6||u16(i+34)!==0)throw new TypeError('Unsupported workbook part.');
  const name=decoder.decode(bytes.subarray(i+46,i+46+nameLen));
  if(!/^[\[\]A-Za-z_][\[\]A-Za-z0-9_./-]*$/.test(name)||name.split('/').some(part=>!part||part==='.'||part==='..')||entries.has(name))throw new TypeError('Workbook contains an unsupported or duplicate path.');
  if(u32(head)!==0x04034b50||u16(head+6)!==flags||u16(head+8)!==method||u16(head+26)!==nameLen)throw new TypeError('Workbook part header does not match.');
  const position=head+30+nameLen+u16(head+28);
  if(position+compressed>start||decoder.decode(bytes.subarray(head+30,head+30+nameLen))!==name||method===0&&size!==compressed)throw new TypeError('Workbook part exceeds its bounds.');
  expanded+=size;
  if(expanded>10e6)throw new RangeError('Workbook content is too large.');
  entries.set(name,{size,method,data:bytes.subarray(position,position+compressed),crc});
  i+=46+nameLen+extra+comment;
 }
 if(i!==end)throw new TypeError('Workbook directory does not match.');
 return {
  names:[...entries.keys()],
  async read(name){
   const part=entries.get(name);
   if(!part)return null;
   let out=part.data;
   if(part.method===8){
    const stream=new Blob([part.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader=stream.getReader();
    out=new Uint8Array(part.size);
    let offset=0;
    try{
     for(;;){const {done,value}=await reader.read();if(done)break;
      if(offset+value.length>out.length)throw new RangeError('Workbook content is too large.');
      out.set(value,offset);offset+=value.length;
     }
    }finally{await reader.cancel().catch(()=>{});}
    if(offset!==part.size)throw new TypeError('Workbook part length does not match.');
   }
   if(crc32(out)!==part.crc)throw new TypeError('Workbook part did not pass its integrity check.');
   return decoder.decode(out);
  }
 };
}
