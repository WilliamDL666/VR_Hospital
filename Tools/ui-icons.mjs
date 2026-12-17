// Stroke masters, 24-unit grid. The portable Unity texture is baked from these original paths.
import {createRequire} from 'node:module';
const {createCanvas,loadImage}=createRequire(import.meta.url)(process.env.LAB_CANVAS||'@napi-rs/canvas');
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const paths={
    mark:'M8 4V2.5h8v5.6h5.5v7.8H16v5.6H8v-5.6H2.5V8.1H8V4 M3 12h5l2-3 3 6 2-3h6',
    play:'M6 3.8L20 12 6 20.2Z',
    sound:'M3 9h4l5-4.7v15.4L7 15H3Z M16 8a5.3 5.3 0 010 8 M19 4.7a10.4 10.4 0 010 14.6',
    mute:'M3 9h4l5-4.7v15.4L7 15H3Z M16 9.5l5 5m0-5-5 5',
    help:'M12 21.5a9.5 9.5 0 110-19 9.5 9.5 0 010 19 M9 9a3 3 0 116 0c0 2.4-3 2.6-3 4.5 M12 16.8v.2',
    exit:'M12 2v9 M6.5 5.2a9 9 0 1011 0',
    history:'M3 10a9 9 0 119 11 9 9 0 01-8-4.8 M2.5 4.5v6h5.7 M12 7v5l3.5 2.5',
    map:'M2.5 5l6-2.7 7 3.4 6-2.6V19l-6 2.7-7-3.3-6 2.5z M8.5 2.5v16 M15.5 5.6v16',
    arrow:'M3 12h17 M13 5l7 7-7 7',go:'M5 19L19 5 M6 5h13v13',
    check:'M4.5 12.5l4.8 4.8L20 6.7',
    flip:'M3 8h17l-4-4 M21 16H4l4 4',
    scrub:'M8 3L3 6 1.6 11l4.3 1.3V21H18v-8.7l4.3-1.3L21 6l-5-3-4 5z M8 3h8 M13.5 12.5h2V15h-2z',
    coat:'M8 3L3 6 1.5 18.7l3.2.8 1.9-9.8L6 21h12l-.6-11.3 1.9 9.8 3.2-.8L21 6l-5-3-4 5z M8 3h8 M12 8v13',
    pin:'M12 22S4 14.1 4 9.6a8 8 0 1116 0C20 14.3 12 22 12 22 M12 12.3a2.9 2.9 0 110-5.8 2.9 2.9 0 010 5.8',
    list:'M8 4H4v17h16V4h-4 M8 2h8v4H8z M8 11h.3 M12 11h4 M8 16h.3 M12 16h4',
    cart:'M2 3h3l2.5 12h11l3-8H6 M9 21a1.4 1.4 0 110-2.8A1.4 1.4 0 019 21 M18 21a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8',
    eye:'M2 12Q12-3 22 12 12 27 2 12z M12 15.2a3.2 3.2 0 110-6.4 3.2 3.2 0 010 6.4',
    pause:'M7 5h2v14H7z M15 5h2v14h-2z',
    more:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',
    focus:'M2 8V3h6 M16 3h6v5 M2 16v5h6 M22 16v5h-6 M12 15a3 3 0 110-6 3 3 0 010 6',
    mouse:'M12 2a7 7 0 017 7v6a7 7 0 01-14 0V9a7 7 0 017-7 M12 2v9 M5 11h14 M9 6v1',
    cube:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
    home:'M2 11l10-9 10 9 M5 9v12h5v-7h4v7h5V9',
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    minus:'M4 12h16',plus:'M4 12h16 M12 4v16',
    aim:'M12 20a8 8 0 110-16 8 8 0 010 16 M12 1.6v5 M12 17.4v5 M1.6 12h5 M17.4 12h5 M12 11.6v.8',
    restart:'M6 4L2 8l4 4 M2 8h11a6 6 0 010 12H8',
    info:'M12 21.5a9.5 9.5 0 110-19 9.5 9.5 0 010 19 M11 11h1v5h1 M12 7.5v.1',
    monitor:'M2 4h20v13H2z M12 17v4 M8 21h8 M5 11h3l2-4 3 7 2-3h4'
};
const sheet=createCanvas(1024,512), ctx=sheet.getContext('2d');
let index=0;
if(process.argv.includes('--preview'))mkdirSync('../../../marks',{recursive:true});
for(const [name,path] of Object.entries(paths)){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28" width="128" height="128"><path d="'+path+'" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
 const im=await loadImage(Buffer.from(svg));
 ctx.drawImage(im,index%8*128,Math.floor(index/8)*128);
 if(process.argv.includes('--preview'))writeFileSync('../../../marks/'+name+'.svg',svg.replace('white','#11334a'));
 index++;
}
writeFileSync('../Assets/Resources/ClinicGlyphs.png',sheet.toBuffer('image/png'));
console.log(Object.keys(paths).join(' '));
