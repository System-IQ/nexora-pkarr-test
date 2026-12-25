import DHT from 'bittorrent-dht'

const shortId = '483920174563'
const profile = {
  nexora_id: 'NxTEST123',
  pubkey: 'ed25519_test_pubkey_hex_64_chars_xxxxxxxxxxxxxxxxxxxxxxxxxxx',
  display_name: 'Test User',
  profile_sig: 'sig_test_hex',
  short_id: shortId,
}

const key = Buffer.from(shortId).toString('hex')
const value = Buffer.from(JSON.stringify(profile))

const dht = new DHT()

dht.on('ready', () => {
  console.log('DHT ready')

  // PUT 3 مرات (كل 10 ثوانٍ) لضمان الانتشار
  let putCount = 0
  const putInterval = setInterval(() => {
    dht.put({ v: value }, (err, hash, n) => {
      putCount++
      if (err) console.log(`PUT #${putCount} err:`, err.message)
      else console.log(`PUT #${putCount} success! hash:`, hash.toString('hex'), 'nodes:', n)
      if (putCount >= 3) clearInterval(putInterval)
    })
  }, 10000)

  // انتظر 60 ثانية ثم GET
  setTimeout(() => {
    dht.destroy()
    console.log('\n--- GET from fresh client (after 60s) ---')

    const dht2 = new DHT()
    dht2.on('ready', () => {
      dht2.get(key, (err, res) => {
        if (err) {
          console.log('GET err:', err.message)
        } else if (res && res.v) {
          const got = JSON.parse(res.v.toString())
          console.log('GET success!')
          console.log('  nexora_id:', got.nexora_id)
          console.log('  username:', got.display_name)
        } else {
          console.log('GET returned null again')
          console.log('  Try: wait longer, or run from different network')
        }
        dht2.destroy()
        process.exit(0)
      })
    })
  }, 60000)
})

setTimeout(() => {
  console.log('Timeout - destroying')
  dht.destroy()
  process.exit(1)
}, 90000)
