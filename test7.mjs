import DHT from 'bittorrent-dht'
import * as ed from '@noble/ed25519'
import { createHash } from 'crypto'

// 1. keypair (Ed25519) — @noble/ed25519 v3
const secretKey = ed.utils.randomSecretKey()
const publicKey = await ed.getPublicKeyAsync(secretKey)

console.log('pk (pubkey):', Buffer.from(publicKey).toString('hex'))

// 2. key = SHA256(pk) — هذا ما نبحث به
const key = createHash('sha256').update(Buffer.from(publicKey)).digest()
console.log('DHT key:', key.toString('hex'))

// 3. value = JSON (البروفايل)
const profile = { nexora_id: 'NxTEST123', display_name: 'Test User' }
const value = Buffer.from(JSON.stringify(profile))

// 4. DHT مع verify (ضروري للـ mutable get) 
const dht = new DHT({
  verify: (sig, val, pub) => {
    try {
      return ed.verify(sig, val, pub)
    } catch {
      return false
    }
  }
})

dht.on('ready', () => {
  console.log('DHT ready, peers:', dht.nodes.toArray().length)

  // 5. PUT mutable
  dht.put({
    k: publicKey,
    seq: 0,
    v: value,
    sign: (buf) => ed.sign(buf, secretKey),
  }, (err, hash) => {
    if (err) {
      console.log('PUT ERROR:', err.message)
      dht.destroy()
      process.exit(1)
    }
    console.log('PUT OK! hash:', hash.toString('hex'))

    // 6. GET بعد 3 ثوانٍ
    setTimeout(() => {
      dht.get(key, (err, res) => {
        if (err) {
          console.log('GET ERROR:', err.message)
        } else if (!res) {
          console.log('GET: null')
        } else {
          console.log('GET OK!')
          console.log('  seq:', res.seq)
          console.log('  value:', res.v.toString())
        }
        dht.destroy()
        process.exit(0)
      })
    }, 3000)
  })
})

setTimeout(() => {
  console.log('Timeout')
  dht.destroy()
  process.exit(1)
}, 30000)
