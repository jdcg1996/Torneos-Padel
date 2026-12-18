import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const name=Buffer.from(type),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([size,name,data,crc])}
for(const size of [192,512]){
 const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
 const pixels=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/size*64,b=y/size*64,edge=(a>=12&&a<=52&&(Math.abs(b-16)<1.5||Math.abs(b-48)<1.5||Math.abs(b-32)<1.5))||(b>=16&&b<=48&&(Math.abs(a-12)<1.5||Math.abs(a-32)<1.5||Math.abs(a-52)<1.5));
  const ball=(a-42)**2+(b-24)**2<25;const color=ball?[216,238,104]:edge?[255,255,255]:[18,107,89];const offset=y*(size*3+1)+1+x*3;for(let k=0;k<3;k++)pixels[offset+k]=color[k];
 }
 writeFileSync('assets/icons/icon-'+size+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]));
}
