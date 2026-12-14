// Assemble the signed-off build assets on Linux, macOS or a recent Windows installation with tar.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'),cp=require('node:child_process')
process.chdir(__dirname)
const digest='95eb2bfa32360f75fa4929028bad59e4a74dee46c35bc9a363f548f88db350a8'
if(!fs.existsSync('dist/index.html')||!fs.existsSync('dist/.release')||fs.readFileSync('dist/.release','utf8')!==digest){
 if(fs.existsSync('dist'))throw Error('Use a clean checkout. Existing dist files will not be overwritten.')
 const tmp=fs.mkdtempSync(path.join(__dirname,'.assembly-'))
 try{
  const hash=crypto.createHash('sha256'), archive=path.join(tmp,'game.tar.gz')
  for(let i=0;i<39;i++){
   const b=fs.readFileSync('assets/game.part-'+String(i).padStart(3,'0'))
   hash.update(b);fs.appendFileSync(archive,b)
  }
  if(hash.digest('hex')!==digest)throw Error('Runtime asset checksum failed')
  cp.execFileSync('tar',['-xzf',archive,'-C',tmp],{stdio:'inherit'})
  fs.writeFileSync(path.join(tmp,'dist/.release'),digest)
  fs.renameSync(path.join(tmp,'dist'),'dist')
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
console.log('Crypt Legends 16.0 assets ready')
