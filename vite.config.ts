import {defineConfig} from 'vite';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
export default defineConfig({base:'./',plugins:[{name:'rollscape-music-catalog',resolveId(id){if(id==='virtual:level-music')return '\0'+id;},load(id){if(id==='\0virtual:level-music'){const files=readdirSync(resolve('public/music'),{withFileTypes:true}).filter(f=>f.isFile()&&/\.(mp3|ogg|wav|m4a|aac|flac)$/i.test(f.name)).map(f=>f.name).sort();return 'export default '+JSON.stringify(files);}}}],build:{rollupOptions:{input:{main:'index.html',admin:'admin/index.html'}}}});
