import {build} from 'esbuild'
import fs from 'node:fs'
const options={entryPoints:['App.jsx'],bundle:true,write:false,minify:true,define:{'process.env.NODE_ENV':'"production"'},external:['fs','path','crypto','node:*'],loader:{'.woff2':'dataurl'},outfile:'app.js'}
const {outputFiles}=await build(options)
const get=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text
fs.writeFileSync('AlpMate.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AlpMate · Game review</title><style>${get('.css')}</style><div id="root"></div><script>${get('.js').replaceAll('</script','<\\/script')}</script></html>`)
fs.appendFileSync('AlpMate.html','<pre hidden>'+fs.readFileSync('NOTICES.txt','utf8').replaceAll('<','&lt;')+'</pre>')
