const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const e=process.env,f=p=>fs.existsSync(path.resolve(p))
let ok=true
function row(k,v,required=true){if(!v&&required)ok=false;console.log((v?'OK  ':required?'FIX ':'OFF ')+k)}
row('Node.js 24 or later',Number(process.versions.node.split('.')[0])>=24)
row('Server and assets',['arena.cjs','backup.cjs','dist/index.html','dist/wc13.js','dist/crypt-assets/relic/scene13-0.webp'].every(f))
row('WalletConnect project ID (optional)',/^[a-f0-9]{32}$/i.test(e.CRYPT_WALLET_PROJECT||''),!!e.CRYPT_WALLET_PROJECT)
row('Canonical HTTPS origin',/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(e.CRYPT_ORIGIN||''),!!(process.argv.includes('--host')||e.CRYPT_AUTH_PROVIDERS||e.CRYPT_STORE_TEST_KEY||e.CRYPT_ORIGIN))
row('Dedicated provider configuration (optional)',!!e.CRYPT_AUTH_PROVIDERS&&e.CRYPT_AUTH_PROVIDERS.split(',').every(v=>['apple','google'].includes(v.trim()))&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(e.CRYPT_AUTH_URL||'')&&/^sb_publishable_[\w-]{10,}$/.test(e.CRYPT_AUTH_PUBLIC||''),!!e.CRYPT_AUTH_PROVIDERS)
row('Checkout sandbox (optional)',/^sk_test_[a-zA-Z0-9]+$/.test(e.CRYPT_STORE_TEST_KEY||''),!!e.CRYPT_STORE_TEST_KEY)
if(process.argv.includes('--host')){
 let writable=false
 try{fs.accessSync(e.CRYPT_DATA,fs.constants.W_OK);writable=true}catch{}
 row('Writable external data path',writable&&path.isAbsolute(e.CRYPT_DATA)&&!path.resolve(e.CRYPT_DATA).startsWith(path.resolve('dist')))
}
console.log('No remote services contacted. Confirm the volume survives replacement and test real providers separately.')
if(!ok)process.exitCode=1
