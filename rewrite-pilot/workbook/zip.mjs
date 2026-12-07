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
