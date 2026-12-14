// Local playtest host. Run manually on a trusted private network with test profiles.
const {networkInterfaces}=require('node:os')
const {resolve}=require('node:path')
const local=Object.values(networkInterfaces()).flat().filter(entry=>
 entry && entry.family==='IPv4' && !entry.internal &&
 /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(entry.address)).map(e=>e.address)
const host=process.argv[2]||(local.length===1?local[0]:'')
if(!host||!local.includes(host)){
 console.log(local.length?'Select the address on your Wi-Fi network. Run one of the following commands.':'Connect this computer to a private Wi-Fi network and retry.')
 for(const ip of local)console.log('node phone.cjs '+ip)
 process.exitCode=1
}else{
 process.env.HOST=host
 process.env.CRYPT_DATA=resolve(__dirname,'server','.phone-study')
 process.env.PORT='4174'
 console.log('Test profiles only. Use the same private Wi-Fi on both devices. Stop with Ctrl+C.')
 console.log('Personal play http://'+host+':4174/')
 console.log('First session http://'+host+':4174/#playtest=1&blind=1')
 console.log('Separate return study http://'+host+':4174/#playtest=1')
 require('./arena.cjs')
}
