import {defineConfig} from 'vite'
import {editorApi} from './src/server/plugin'
export default defineConfig({plugins:[editorApi()],server:{host:'127.0.0.1',open:'http://localhost:5173',port:5173,strictPort:true,watch:{ignored:['**/content/.history/**','**/content/assets/**','**/content/site.json','**/tests/screenshots/**','**/dist/**']}}})
